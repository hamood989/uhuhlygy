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
    
    return {
        "total_employees": total_employees,
        "departments": departments_count,
        "landfill": landfill_count,
        "division": division_count,
        "transfers": transfers_count,
        "assignments": assignments_count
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
    
    result = await db.employees.update_one(
        {"id": move_request.employee_id},
        {"$set": {
            "department": move_request.new_department,
            "category": move_request.new_category,
            "current_work": move_request.new_department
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
async def export_backup(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="غير مصرح لك بهذه العملية")
    
    employees = await db.employees.find({}, {"_id": 0}).to_list(10000)
    transfers = await db.transfers.find({}, {"_id": 0}).to_list(10000)
    assignments = await db.assignments.find({}, {"_id": 0}).to_list(10000)
    
    backup_data = {
        "employees": employees,
        "transfers": transfers,
        "assignments": assignments,
        "backup_date": datetime.now(timezone.utc).isoformat()
    }
    
    return backup_data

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