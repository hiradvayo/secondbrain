"""Background worker. Processing tasks arrive in Phase 6."""

from celery import Celery

from app.core.config import get_settings

celery_app = Celery("secondbrain", broker=get_settings().redis_url.get_secret_value())
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],  # never unpickle messages from the queue
    task_ignore_result=True,  # job status lives in the database
    task_acks_late=True,
    task_time_limit=300,
    broker_connection_retry_on_startup=True,
)
