# 1. Base image with Python 3.12 on a lightweight Debian base
FROM python:3.13-slim

# 2. Prevent .pyc files and flush Python stdout/stderr immediately in Docker logs
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# 3. Working directory inside the container
WORKDIR /app

# 4. Install dependencies first (cached unless requirements.txt changes)
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

# 5. Copy the rest of the Django project into /app
COPY . .

# 6. Collect static files at build time
#    (DJANGO_SECRET_KEY dummy value is only used during build-time collectstatic)
RUN DJANGO_SECRET_KEY=build-time-only-secret python manage.py collectstatic --noinput

# 7. Document the port Gunicorn listens on
EXPOSE 8000

# 8. Apply database migrations on startup, then run Gunicorn
CMD ["sh", "-c", "python manage.py migrate --noinput && exec gunicorn myproject.wsgi:application --bind 0.0.0.0:8000 --workers 2"]