from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from bson import ObjectId
from datetime import datetime, timezone, timedelta
import os
import logging
import bcrypt
import jwt
import openpyxl
import xlsxwriter
import io
import json

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Frontend URL
frontend_url = os.environ.get('FRONTEND_URL', 'http://localhost:3000').strip('"').strip("'")

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"

# ===== Password Hashing =====
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

# ===== JWT Token Management =====
def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]

def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=8),
        "type": "access"
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

# ===== Auth Helper =====
async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="غير مصرح")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="رمز غير صالح")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="المستخدم غير موجود")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="انتهت صلاحية الرمز")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="رمز غير صالح")

# ===== Models =====
class LoginRequest(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: str
    username: str
    role: str

class EmployeeBase(BaseModel):
    name: str
    job_title: str
    current_work: str
    notes: Optional[str] = ""

class EmployeeCreate(EmployeeBase):
    department: str
    category: str

class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    job_title: Optional[str] = None
    current_work: Optional[str] = None
    notes: Optional[str] = None

class Employee(EmployeeBase):
    id: str
    department: str
    category: str
    created_at: str

class TransferBase(BaseModel):
    name: str
    job_title: str
    current_work: str
    department: str
    transferred_to: str
    administrative_order: Optional[str] = ""
    transfer_date: Optional[str] = ""
    notes: Optional[str] = ""

class TransferCreate(TransferBase):
    year: int

class Transfer(TransferBase):
    id: str
    year: int
    created_at: str

class AssignmentBase(BaseModel):
    name: str
    job_title: str
    department: str
    assigned_to: str
    administrative_order: Optional[str] = ""
    assignment_date: Optional[str] = ""
    notes: Optional[str] = ""

class AssignmentCreate(AssignmentBase):
    year: int

class Assignment(AssignmentBase):
    id: str
    year: int
    created_at: str

class MoveEmployeeRequest(BaseModel):
    employee_id: str
    new_department: str
    new_category: str

class GuardSchedule(BaseModel):
    saturday: Optional[str] = ""
    sunday: Optional[str] = ""
    monday: Optional[str] = ""
    tuesday: Optional[str] = ""
    wednesday: Optional[str] = ""
    thursday: Optional[str] = ""
    friday: Optional[str] = ""

class GuardCreate(BaseModel):
    name: str
    department: str
    schedule: GuardSchedule

class GuardUpdate(BaseModel):
    name: Optional[str] = None
    department: Optional[str] = None
    schedule: Optional[GuardSchedule] = None

# ===== Pledges & Warnings =====
class PledgeBase(BaseModel):
    name: str
    pledge_number: Optional[str] = ""
    date: Optional[str] = ""
    phone: Optional[str] = ""
    notes: Optional[str] = ""

class PledgeUpdate(BaseModel):
    name: Optional[str] = None
    pledge_number: Optional[str] = None
    date: Optional[str] = None
    phone: Optional[str] = None
    notes: Optional[str] = None

class WarningBase(BaseModel):
    name: str
    administrative_order: Optional[str] = ""
    date: Optional[str] = ""
    notes: Optional[str] = ""

class WarningUpdate(BaseModel):
    name: Optional[str] = None
    administrative_order: Optional[str] = None
    date: Optional[str] = None
    notes: Optional[str] = None

# ===== Daily Wages =====
class DailyWageBase(BaseModel):
    name: str
    position: Optional[str] = ""           # الصفة (مثل: اجر يومي2024)
    current_work: Optional[str] = ""       # العمل الحالي
    national_id: Optional[str] = ""        # رقم الهوية
    department: Optional[str] = ""         # القسم (الأول، الثاني...)
    days_count: Optional[str] = ""         # عدد الأيام
    total_amount: Optional[str] = ""       # المبلغ الكلي
    start_date: Optional[str] = ""         # تاريخ التشغيل/المباشرة
    notes: Optional[str] = ""
    category: Optional[str] = "active"     # active أو terminated
    termination_date: Optional[str] = ""

class DailyWageUpdate(BaseModel):
    name: Optional[str] = None
    position: Optional[str] = None
    current_work: Optional[str] = None
    national_id: Optional[str] = None
    department: Optional[str] = None
    days_count: Optional[str] = None
    total_amount: Optional[str] = None
    start_date: Optional[str] = None
    notes: Optional[str] = None
    category: Optional[str] = None
    termination_date: Optional[str] = None

# ===== Admin Seeding =====
async def seed_users():
    admin_username = os.environ.get("ADMIN_EMAIL", "admin")
    admin_password = os.environ.get("ADMIN_PASSWORD", "123")
    
    existing_admin = await db.users.find_one({"username": admin_username})
    if existing_admin is None:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "username": admin_username,
            "password_hash": hashed,
            "role": "admin",
            "created_at": datetime.now(timezone.utc)
        })
        logging.info(f"Admin user created: {admin_username}")
    elif not verify_password(admin_password, existing_admin["password_hash"]):
        await db.users.update_one(
            {"username": admin_username},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )
        logging.info(f"Admin password updated")
    
    user_username = os.environ.get("USER_EMAIL", "moh")
    user_password = os.environ.get("USER_PASSWORD", "1436")
    
    existing_user = await db.users.find_one({"username": user_username})
    if existing_user is None:
        hashed = hash_password(user_password)
        await db.users.insert_one({
            "username": user_username,
            "password_hash": hashed,
            "role": "user",
            "created_at": datetime.now(timezone.utc)
        })
        logging.info(f"User created: {user_username}")
    elif not verify_password(user_password, existing_user["password_hash"]):
        await db.users.update_one(
            {"username": user_username},
            {"$set": {"password_hash": hash_password(user_password)}}
        )
        logging.info(f"User password updated")
    
    # Write credentials to test file
    os.makedirs("/app/memory", exist_ok=True)
    with open("/app/memory/test_credentials.md", "w", encoding="utf-8") as f:
        f.write("# بيانات الدخول للاختبار\n\n")
        f.write("## حساب المدير\n")
        f.write(f"- اسم المستخدم: {admin_username}\n")
        f.write(f"- كلمة المرور: {admin_password}\n")
        f.write(f"- الصلاحية: admin\n\n")
        f.write("## حساب المستخدم\n")
        f.write(f"- اسم المستخدم: {user_username}\n")
        f.write(f"- كلمة المرور: {user_password}\n")
        f.write(f"- الصلاحية: user (قراءة فقط)\n\n")
        f.write("## Endpoints\n")
        f.write("- POST /api/auth/login\n")
        f.write("- GET /api/auth/me\n")
        f.write("- POST /api/auth/logout\n")

# ===== Startup Event =====
@app.on_event("startup")
async def startup_event():
    await seed_users()
    await db.users.create_index("username", unique=True)
    await db.employees.create_index([("department", 1), ("category", 1)])
    await db.transfers.create_index("year")
    await db.assignments.create_index("year")
    logging.info("Database indexes created")

# ===== Auth Routes =====
@api_router.post("/auth/login")
async def login(request: LoginRequest, response: Response):
    user = await db.users.find_one({"username": request.username})
    if not user or not verify_password(request.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="اسم المستخدم أو كلمة المرور غير صحيحة")
    
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, user["username"], user["role"])
    
    is_https = frontend_url.startswith("https")
    
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=is_https,
        samesite="none" if is_https else "lax",
        max_age=28800,
        path="/"
    )
    
    return {
        "id": user_id,
        "username": user["username"],
        "role": user["role"]
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    return {"message": "تم تسجيل الخروج بنجاح"}

# ===== Global Search Route =====
@api_router.get("/search")
async def global_search(q: str, current_user: dict = Depends(get_current_user)):
    """Search across employees, transfers, and assignments by name or job_title."""
    if not q or len(q.strip()) < 2:
        return {"employees": [], "transfers": [], "assignments": []}
    
    regex = {"$regex": q.strip(), "$options": "i"}
    name_or_job = {"$or": [{"name": regex}, {"job_title": regex}]}
    
    employees = await db.employees.find(name_or_job, {"_id": 0}).to_list(100)
    transfers = await db.transfers.find(name_or_job, {"_id": 0}).to_list(100)
    assignments = await db.assignments.find(name_or_job, {"_id": 0}).to_list(100)
    pledges = await db.pledges.find({"name": regex}, {"_id": 0}).to_list(100)
    warnings = await db.warnings.find({"name": regex}, {"_id": 0}).to_list(100)
    
    return {
        "employees": employees,
        "transfers": transfers,
        "assignments": assignments,
        "pledges": pledges,
        "warnings": warnings,
        "total": len(employees) + len(transfers) + len(assignments) + len(pledges) + len(warnings)
    }

# ===== Stats Route =====
@api_router.get("/stats")
async def get_stats(current_user: dict = Depends(get_current_user)):
    total_employees = await db.employees.count_documents({})
    departments_count = {}
    for i in range(1, 13):
        count = await db.employees.count_documents({"department": f"القسم {i}", "category": "department"})
        departments_count[f"القسم {i}"] = count
    
    landfill_count = await db.employees.count_documents({"department": "وحدة الطمر الصحي", "category": "landfill"})
    division_count = await db.employees.count_documents({"category": "division"})
    
    transfers_count = await db.transfers.count_documents({})
    assignments_count = await db.assignments.count_documents({})
    pledges_count = await db.pledges.count_documents({})
    warnings_count = await db.warnings.count_documents({})
    daily_wages_active = await db.daily_wages.count_documents({"category": "active"})
    daily_wages_terminated = await db.daily_wages.count_documents({"category": "terminated"})
    guards_count = await db.guards.count_documents({})
    
    return {
        "total_employees": total_employees,
        "departments": departments_count,
        "landfill": landfill_count,
        "division": division_count,
        "transfers": transfers_count,
        "assignments": assignments_count,
        "pledges": pledges_count,
        "warnings": warnings_count,
        "daily_wages_active": daily_wages_active,
        "daily_wages_terminated": daily_wages_terminated,
        "guards": guards_count
    }

# ===== Employee Routes =====
@api_router.get("/employees")
async def get_employees(
    department: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if department:
        query["department"] = department
    if category:
        query["category"] = category
    if search:
        query["name"] = {"$regex": search, "$options": "i"}
    
    employees = await db.employees.find(query, {"_id": 0}).to_list(1000)
    return employees

@api_router.get("/employees/{employee_id}")
async def get_employee(employee_id: str, current_user: dict = Depends(get_current_user)):
    employee = await db.employees.find_one({"id": employee_id}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="الموظف غير موجود")
    return employee

@api_router.post("/employees")
async def create_employee(employee: EmployeeCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    employee_dict = employee.model_dump()
    employee_dict["id"] = str(ObjectId())
    employee_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.employees.insert_one(employee_dict)
    return {"message": "تم إضافة الموظف بنجاح", "id": employee_dict["id"]}

@api_router.put("/employees/{employee_id}")
async def update_employee(
    employee_id: str,
    employee: EmployeeUpdate,
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    update_data = {k: v for k, v in employee.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="لا توجد بيانات للتحديث")
    
    result = await db.employees.update_one({"id": employee_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="الموظف غير موجود")
    
    return {"message": "تم تحديث بيانات الموظف بنجاح"}

@api_router.delete("/employees/{employee_id}")
async def delete_employee(employee_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    result = await db.employees.delete_one({"id": employee_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="الموظف غير موجود")
    
    return {"message": "تم حذف الموظف بنجاح"}

# ===== Move Employee =====
@api_router.post("/employees/move")
async def move_employee(move_request: MoveEmployeeRequest, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    # Preserve current_work — only change department/category
    result = await db.employees.update_one(
        {"id": move_request.employee_id},
        {"$set": {
            "department": move_request.new_department,
            "category": move_request.new_category
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="الموظف غير موجود")
    
    return {"message": "تم نقل الموظف بنجاح"}

# ===== Transfer Routes =====
@api_router.get("/transfers")
async def get_transfers(year: Optional[int] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if year:
        query["year"] = year
    
    transfers = await db.transfers.find(query, {"_id": 0}).to_list(1000)
    return transfers

@api_router.post("/transfers")
async def create_transfer(transfer: TransferCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    transfer_dict = transfer.model_dump()
    transfer_dict["id"] = str(ObjectId())
    transfer_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.transfers.insert_one(transfer_dict)
    return {"message": "تم إضافة المنقول بنجاح", "id": transfer_dict["id"]}

@api_router.put("/transfers/{transfer_id}")
async def update_transfer(transfer_id: str, transfer: TransferBase, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    result = await db.transfers.update_one({"id": transfer_id}, {"$set": transfer.model_dump()})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="السجل غير موجود")
    
    return {"message": "تم تحديث البيانات بنجاح"}

@api_router.delete("/transfers/{transfer_id}")
async def delete_transfer(transfer_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    result = await db.transfers.delete_one({"id": transfer_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="السجل غير موجود")
    
    return {"message": "تم حذف السجل بنجاح"}

# ===== Assignment Routes =====
@api_router.get("/assignments")
async def get_assignments(year: Optional[int] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if year:
        query["year"] = year
    
    assignments = await db.assignments.find(query, {"_id": 0}).to_list(1000)
    return assignments

@api_router.post("/assignments")
async def create_assignment(assignment: AssignmentCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    assignment_dict = assignment.model_dump()
    assignment_dict["id"] = str(ObjectId())
    assignment_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.assignments.insert_one(assignment_dict)
    return {"message": "تم إضافة المنسب بنجاح", "id": assignment_dict["id"]}

@api_router.put("/assignments/{assignment_id}")
async def update_assignment(assignment_id: str, assignment: AssignmentBase, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    result = await db.assignments.update_one({"id": assignment_id}, {"$set": assignment.model_dump()})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="السجل غير موجود")
    
    return {"message": "تم تحديث البيانات بنجاح"}

@api_router.delete("/assignments/{assignment_id}")
async def delete_assignment(assignment_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    result = await db.assignments.delete_one({"id": assignment_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="السجل غير موجود")
    
    return {"message": "تم حذف السجل بنجاح"}

# ===== Guards Routes =====
@api_router.get("/guards")
async def get_guards(current_user: dict = Depends(get_current_user)):
    guards = await db.guards.find({}, {"_id": 0}).to_list(500)
    return guards

@api_router.post("/guards")
async def create_guard(guard: GuardCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    guard_dict = guard.model_dump()
    guard_dict["id"] = str(ObjectId())
    guard_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.guards.insert_one(guard_dict)
    return {"message": "تم إضافة الحارس بنجاح", "id": guard_dict["id"]}

@api_router.put("/guards/{guard_id}")
async def update_guard(guard_id: str, guard: GuardUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    update_data = {k: v for k, v in guard.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="لا توجد بيانات للتحديث")
    result = await db.guards.update_one({"id": guard_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="الحارس غير موجود")
    return {"message": "تم تحديث البيانات بنجاح"}

@api_router.delete("/guards/{guard_id}")
async def delete_guard(guard_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    result = await db.guards.delete_one({"id": guard_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="الحارس غير موجود")
    return {"message": "تم حذف الحارس بنجاح"}

# ===== Pledges Routes =====
@api_router.get("/pledges")
async def get_pledges(current_user: dict = Depends(get_current_user)):
    items = await db.pledges.find({}, {"_id": 0}).to_list(2000)
    return items

@api_router.post("/pledges")
async def create_pledge(pledge: PledgeBase, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    data = pledge.model_dump()
    data["id"] = str(ObjectId())
    data["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.pledges.insert_one(data)
    return {"message": "تم إضافة التعهد بنجاح", "id": data["id"]}

@api_router.put("/pledges/{item_id}")
async def update_pledge(item_id: str, pledge: PledgeUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    update_data = {k: v for k, v in pledge.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="لا توجد بيانات للتحديث")
    result = await db.pledges.update_one({"id": item_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="التعهد غير موجود")
    return {"message": "تم تحديث التعهد بنجاح"}

@api_router.delete("/pledges/{item_id}")
async def delete_pledge(item_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    result = await db.pledges.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="التعهد غير موجود")
    return {"message": "تم حذف التعهد بنجاح"}

# ===== Warnings Routes =====
@api_router.get("/warnings")
async def get_warnings(current_user: dict = Depends(get_current_user)):
    items = await db.warnings.find({}, {"_id": 0}).to_list(5000)
    return items

@api_router.post("/warnings")
async def create_warning(warning: WarningBase, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    data = warning.model_dump()
    data["id"] = str(ObjectId())
    data["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.warnings.insert_one(data)
    return {"message": "تم إضافة الإنذار بنجاح", "id": data["id"]}

@api_router.put("/warnings/{item_id}")
async def update_warning(item_id: str, warning: WarningUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    update_data = {k: v for k, v in warning.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="لا توجد بيانات للتحديث")
    result = await db.warnings.update_one({"id": item_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="الإنذار غير موجود")
    return {"message": "تم تحديث الإنذار بنجاح"}

@api_router.delete("/warnings/{item_id}")
async def delete_warning(item_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    result = await db.warnings.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="الإنذار غير موجود")
    return {"message": "تم حذف الإنذار بنجاح"}

# ===== Daily Wages Routes =====
@api_router.get("/daily-wages")
async def get_daily_wages(current_user: dict = Depends(get_current_user)):
    items = await db.daily_wages.find({}, {"_id": 0}).to_list(5000)
    return items

@api_router.post("/daily-wages")
async def create_daily_wage(wage: DailyWageBase, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    data = wage.model_dump()
    data["id"] = str(ObjectId())
    data["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.daily_wages.insert_one(data)
    return {"message": "تم إضافة السجل بنجاح", "id": data["id"]}

@api_router.put("/daily-wages/{item_id}")
async def update_daily_wage(item_id: str, wage: DailyWageUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    update_data = {k: v for k, v in wage.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="لا توجد بيانات للتحديث")
    result = await db.daily_wages.update_one({"id": item_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="السجل غير موجود")
    return {"message": "تم تحديث السجل بنجاح"}

@api_router.delete("/daily-wages/{item_id}")
async def delete_daily_wage(item_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    result = await db.daily_wages.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="السجل غير موجود")
    return {"message": "تم حذف السجل بنجاح"}

@api_router.post("/import/daily-wages")
async def import_daily_wages(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    # Map sheet name -> arabic ordinal name
    dept_map = {
        'قسم1': 'الأول', 'قسم2': 'الثاني', 'قسم3': 'الثالث', 'قسم4': 'الرابع',
        'قسم5': 'الخامس', 'قسم6': 'السادس', 'قسم7': 'السابع', 'قسم8': 'الثامن',
        'قسم9': 'التاسع', 'قسم10': 'العاشر'
    }
    
    def s(v):
        if v is None: return ""
        if isinstance(v, float) and v.is_integer(): return str(int(v))
        if hasattr(v, 'strftime'): return v.strftime('%Y-%m-%d')
        return str(v).strip()
    
    try:
        contents = await file.read()
        workbook = openpyxl.load_workbook(io.BytesIO(contents), data_only=True)
        active_count = 0
        terminated_count = 0
        
        for sn in workbook.sheetnames:
            ws = workbook[sn]
            if sn in dept_map:
                # Department wage sheet
                # Detect header to know if رقم الهوية column exists (column 5)
                headers = [s(c.value) for c in ws[1]]
                has_national_id = 'رقم الهوية' in headers
                
                for row in ws.iter_rows(min_row=2, values_only=True):
                    if not row or not row[1]:
                        continue
                    name = s(row[1])
                    if not name:
                        continue
                    
                    # Position is col 2, current_work col 3
                    position = s(row[2]) if len(row) > 2 else ""
                    current_work = s(row[3]) if len(row) > 3 else ""
                    
                    if has_national_id:
                        national_id = s(row[4]) if len(row) > 4 else ""
                        department = s(row[5]) if len(row) > 5 else dept_map[sn]
                        days_count = s(row[6]) if len(row) > 6 else ""
                        total_amount = s(row[7]) if len(row) > 7 else ""
                        notes = s(row[8]) if len(row) > 8 else ""
                        start_date = s(row[9]) if len(row) > 9 else ""
                    else:
                        national_id = ""
                        department = s(row[4]) if len(row) > 4 else dept_map[sn]
                        days_count = s(row[5]) if len(row) > 5 else ""
                        total_amount = s(row[6]) if len(row) > 6 else ""
                        notes = s(row[7]) if len(row) > 7 else ""
                        start_date = s(row[8]) if len(row) > 8 else ""
                    
                    # Use map fallback if department field empty
                    if not department.strip():
                        department = dept_map[sn]
                    
                    data = {
                        "id": str(ObjectId()),
                        "name": name,
                        "position": position,
                        "current_work": current_work,
                        "national_id": national_id,
                        "department": department.strip(),
                        "days_count": days_count,
                        "total_amount": total_amount,
                        "start_date": start_date,
                        "notes": notes,
                        "category": "active",
                        "termination_date": "",
                        "created_at": datetime.now(timezone.utc).isoformat()
                    }
                    await db.daily_wages.insert_one(data)
                    active_count += 1
            
            elif 'انهاء' in sn or 'إنهاء' in sn:
                # Termination sheet: ت | الاسم | الصفة | العمل الحالي | رقم الهوية | القسم | تاريخ المباشرة | تاريخ انهاء الخدمات
                for row in ws.iter_rows(min_row=2, values_only=True):
                    if not row or not row[1]:
                        continue
                    name = s(row[1])
                    if not name:
                        continue
                    data = {
                        "id": str(ObjectId()),
                        "name": name,
                        "position": s(row[2]) if len(row) > 2 else "",
                        "current_work": s(row[3]) if len(row) > 3 else "",
                        "national_id": s(row[4]) if len(row) > 4 else "",
                        "department": (s(row[5]) if len(row) > 5 else "").strip(),
                        "days_count": "",
                        "total_amount": "",
                        "start_date": s(row[6]) if len(row) > 6 else "",
                        "notes": "",
                        "category": "terminated",
                        "termination_date": s(row[7]) if len(row) > 7 else "",
                        "created_at": datetime.now(timezone.utc).isoformat()
                    }
                    await db.daily_wages.insert_one(data)
                    terminated_count += 1
        
        return {"message": f"تم استيراد {active_count} عامل نشط و {terminated_count} منتهي الخدمة"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"خطأ في استيراد الملف: {str(e)}")

# ===== Import Pledges & Warnings Excel =====
@api_router.post("/import/pledges-warnings")
async def import_pledges_warnings(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    try:
        contents = await file.read()
        workbook = openpyxl.load_workbook(io.BytesIO(contents), data_only=True)
        pledges_count = 0
        warnings_count = 0
        
        def fmt_date(v):
            if not v:
                return ""
            if hasattr(v, 'strftime'):
                return v.strftime('%Y-%m-%d')
            return str(v)
        
        def fmt_str(v):
            if v is None:
                return ""
            if isinstance(v, float) and v.is_integer():
                return str(int(v))
            return str(v).strip()
        
        for sn in workbook.sheetnames:
            ws = workbook[sn]
            # Detect type by sheet name
            is_pledge = 'تعهد' in sn or 'التعهدات' in sn
            is_warning = 'انذار' in sn or 'إنذار' in sn or 'الانذارات' in sn or 'الإنذارات' in sn
            if not is_pledge and not is_warning:
                continue
            
            # Skip first 2 rows (title + headers)
            for row in ws.iter_rows(min_row=3, values_only=True):
                if not row or not row[1]:  # Name is at index 1
                    continue
                name = fmt_str(row[1])
                if not name:
                    continue
                
                if is_pledge:
                    # ت | الاسم | رقم التعهد | التاريخ | رقم الهاتف | الملاحظات
                    data = {
                        "id": str(ObjectId()),
                        "name": name,
                        "pledge_number": fmt_str(row[2]) if len(row) > 2 else "",
                        "date": fmt_date(row[3]) if len(row) > 3 else "",
                        "phone": fmt_str(row[4]) if len(row) > 4 else "",
                        "notes": fmt_str(row[5]) if len(row) > 5 else "",
                        "created_at": datetime.now(timezone.utc).isoformat()
                    }
                    await db.pledges.insert_one(data)
                    pledges_count += 1
                else:
                    # ت | الاسم | الامر الإداري | التاريخ | الملاحظات
                    data = {
                        "id": str(ObjectId()),
                        "name": name,
                        "administrative_order": fmt_str(row[2]) if len(row) > 2 else "",
                        "date": fmt_date(row[3]) if len(row) > 3 else "",
                        "notes": fmt_str(row[4]) if len(row) > 4 else "",
                        "created_at": datetime.now(timezone.utc).isoformat()
                    }
                    await db.warnings.insert_one(data)
                    warnings_count += 1
        
        return {"message": f"تم استيراد {pledges_count} تعهد و {warnings_count} إنذار بنجاح"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"خطأ في استيراد الملف: {str(e)}")

# ===== Import Excel Route =====
@api_router.post("/import/excel")
async def import_excel(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    try:
        contents = await file.read()
        workbook = openpyxl.load_workbook(io.BytesIO(contents))
        sheet = workbook.active
        
        imported_count = 0
        for row in sheet.iter_rows(min_row=2, values_only=True):
            if not row[0]:
                continue
            
            name = str(row[0]) if row[0] else ""
            job_title = str(row[1]) if row[1] else ""
            current_work = str(row[2]) if row[2] else ""
            department = str(row[3]) if row[3] else ""
            notes = str(row[4]) if len(row) > 4 and row[4] else ""
            
            # Determine category
            category = "department"
            if "الطمر" in department or "طمر" in department:
                category = "landfill"
                department = "وحدة الطمر الصحي"
            elif "شعبة" in department:
                category = "division"
                department = "كادر شعبة البيئة"
            
            employee_data = {
                "id": str(ObjectId()),
                "name": name,
                "job_title": job_title,
                "current_work": current_work,
                "department": department,
                "category": category,
                "notes": notes,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            
            await db.employees.insert_one(employee_data)
            imported_count += 1
        
        return {"message": f"تم استيراد {imported_count} موظف بنجاح"}
    
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"خطأ في استيراد الملف: {str(e)}")

# ===== Backup Route =====
@api_router.get("/export/backup")
async def export_backup(format: str = "json", current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    employees = await db.employees.find({}, {"_id": 0}).to_list(10000)
    transfers = await db.transfers.find({}, {"_id": 0}).to_list(10000)
    assignments = await db.assignments.find({}, {"_id": 0}).to_list(10000)
    guards = await db.guards.find({}, {"_id": 0}).to_list(10000)
    pledges = await db.pledges.find({}, {"_id": 0}).to_list(10000)
    warnings = await db.warnings.find({}, {"_id": 0}).to_list(10000)
    daily_wages = await db.daily_wages.find({}, {"_id": 0}).to_list(10000)
    
    if format == "excel":
        output = io.BytesIO()
        workbook = xlsxwriter.Workbook(output)
        
        # Styles
        header_fmt = workbook.add_format({
            'bold': True, 'bg_color': '#047857', 'font_color': 'white',
            'border': 1, 'align': 'right', 'font_size': 12
        })
        cell_fmt = workbook.add_format({'border': 1, 'align': 'right', 'text_wrap': True})
        dept_fmt = workbook.add_format({
            'bold': True, 'bg_color': '#f0fdf4', 'border': 1,
            'align': 'right', 'font_size': 11
        })
        
        # Group employees by department
        dept_groups = {}
        for emp in employees:
            dept = emp.get("department", "غير محدد")
            if dept not in dept_groups:
                dept_groups[dept] = []
            dept_groups[dept].append(emp)
        
        # Sheet: الموظفين
        ws = workbook.add_worksheet("الموظفين")
        ws.right_to_left()
        ws.set_column(0, 0, 8)
        ws.set_column(1, 1, 30)
        ws.set_column(2, 2, 20)
        ws.set_column(3, 3, 25)
        ws.set_column(4, 4, 15)
        ws.set_column(5, 5, 30)
        
        headers = ["ت", "الاسم الكامل", "العنوان الوظيفي", "العمل الحالي", "القسم", "الملاحظات"]
        for col, h in enumerate(headers):
            ws.write(0, col, h, header_fmt)
        
        row = 1
        for dept_name in sorted(dept_groups.keys()):
            ws.merge_range(row, 0, row, 5, dept_name, dept_fmt)
            row += 1
            for i, emp in enumerate(dept_groups[dept_name]):
                ws.write(row, 0, i + 1, cell_fmt)
                ws.write(row, 1, emp.get("name", ""), cell_fmt)
                ws.write(row, 2, emp.get("job_title", ""), cell_fmt)
                ws.write(row, 3, emp.get("current_work", ""), cell_fmt)
                ws.write(row, 4, emp.get("department", ""), cell_fmt)
                ws.write(row, 5, emp.get("notes", ""), cell_fmt)
                row += 1
        
        # Sheet: المنقولين
        ws2 = workbook.add_worksheet("المنقولين")
        ws2.right_to_left()
        ws2.set_column(0, 0, 8)
        ws2.set_column(1, 7, 22)
        t_headers = ["ت", "الاسم", "العنوان الوظيفي", "القسم", "الجهة المنقول إليها", "الأمر الإداري", "التاريخ", "الملاحظات"]
        for col, h in enumerate(t_headers):
            ws2.write(0, col, h, header_fmt)
        for i, t in enumerate(transfers):
            ws2.write(i+1, 0, i+1, cell_fmt)
            ws2.write(i+1, 1, t.get("name",""), cell_fmt)
            ws2.write(i+1, 2, t.get("job_title",""), cell_fmt)
            ws2.write(i+1, 3, t.get("department",""), cell_fmt)
            ws2.write(i+1, 4, t.get("transferred_to",""), cell_fmt)
            ws2.write(i+1, 5, t.get("administrative_order",""), cell_fmt)
            ws2.write(i+1, 6, t.get("transfer_date",""), cell_fmt)
            ws2.write(i+1, 7, t.get("notes",""), cell_fmt)
        
        # Sheet: المنسبين
        ws3 = workbook.add_worksheet("المنسبين")
        ws3.right_to_left()
        ws3.set_column(0, 0, 8)
        ws3.set_column(1, 6, 22)
        a_headers = ["ت", "الاسم", "العنوان الوظيفي", "القسم", "الجهة المنسب إليها", "الأمر الإداري", "التاريخ", "الملاحظات"]
        for col, h in enumerate(a_headers):
            ws3.write(0, col, h, header_fmt)
        for i, a in enumerate(assignments):
            ws3.write(i+1, 0, i+1, cell_fmt)
            ws3.write(i+1, 1, a.get("name",""), cell_fmt)
            ws3.write(i+1, 2, a.get("job_title",""), cell_fmt)
            ws3.write(i+1, 3, a.get("department",""), cell_fmt)
            ws3.write(i+1, 4, a.get("assigned_to",""), cell_fmt)
            ws3.write(i+1, 5, a.get("administrative_order",""), cell_fmt)
            ws3.write(i+1, 6, a.get("assignment_date",""), cell_fmt)
            ws3.write(i+1, 7, a.get("notes",""), cell_fmt)
        
        workbook.close()
        output.seek(0)
        
        from starlette.responses import StreamingResponse
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=backup.xlsx"}
        )
    
    # Default: JSON
    backup_data = {
        "employees": employees,
        "transfers": transfers,
        "assignments": assignments,
        "guards": guards,
        "pledges": pledges,
        "warnings": warnings,
        "daily_wages": daily_wages,
        "backup_date": datetime.now(timezone.utc).isoformat()
    }
    return backup_data

# ===== Restore Backup Route =====
@api_router.post("/import/restore")
async def restore_backup(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    try:
        contents = await file.read()
        data = json.loads(contents)
        
        restored = {}
        if "employees" in data and data["employees"]:
            await db.employees.delete_many({})
            await db.employees.insert_many(data["employees"])
            restored["employees"] = len(data["employees"])
        if "transfers" in data and data["transfers"]:
            await db.transfers.delete_many({})
            await db.transfers.insert_many(data["transfers"])
            restored["transfers"] = len(data["transfers"])
        if "assignments" in data and data["assignments"]:
            await db.assignments.delete_many({})
            await db.assignments.insert_many(data["assignments"])
            restored["assignments"] = len(data["assignments"])
        if "guards" in data and data["guards"]:
            await db.guards.delete_many({})
            await db.guards.insert_many(data["guards"])
            restored["guards"] = len(data["guards"])
        if "pledges" in data and data["pledges"]:
            await db.pledges.delete_many({})
            await db.pledges.insert_many(data["pledges"])
            restored["pledges"] = len(data["pledges"])
        if "warnings" in data and data["warnings"]:
            await db.warnings.delete_many({})
            await db.warnings.insert_many(data["warnings"])
            restored["warnings"] = len(data["warnings"])
        if "daily_wages" in data and data["daily_wages"]:
            await db.daily_wages.delete_many({})
            await db.daily_wages.insert_many(data["daily_wages"])
            restored["daily_wages"] = len(data["daily_wages"])
        
        msg = "تم استعادة: " + "، ".join([f"{v} {k}" for k, v in restored.items()])
        return {"message": msg}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"خطأ في استعادة النسخة: {str(e)}")

# Include router
app.include_router(api_router)

# CORS
cors_origins = [
    frontend_url,
    "http://beea.local:3000",
    "http://192.168.1.100:3000",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()