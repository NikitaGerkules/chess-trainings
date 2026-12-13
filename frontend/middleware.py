# myapp/middleware.py
import time
import logging

logger = logging.getLogger(__name__)

class ResponseTimeMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start_time = time.monotonic()
        response = self.get_response(request)
        duration = (time.monotonic() - start_time) * 1000  # в миллисекундах
        
        # Логируем или добавляем в заголовок ответа
        logger.info(f"Path: {request.path} | Time: {duration:.2f}ms")
        response['X-Response-Time'] = f"{duration:.2f}ms"
        return response