from fastapi import APIRouter, File, Form, UploadFile

from app.ingestion import process_uploads
from app.models import UploadResponse
from app.vector_store import delete_project, list_projects

router = APIRouter(prefix="/api", tags=["upload"])


@router.post("/upload", response_model=UploadResponse)
async def upload_files(
    project: str = Form(...),
    files: list[UploadFile] = File(...),
):
    result = await process_uploads(project, files)
    return UploadResponse(**result)


@router.get("/projects")
async def get_projects():
    return {"projects": list_projects()}


@router.delete("/projects/{project}")
async def remove_project(project: str):
    delete_project(project)
    return {"deleted": project}
