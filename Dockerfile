FROM python:3.12-slim

WORKDIR /app

COPY db.py server.py requirements.txt ./
COPY static ./static

ENV NK_HOST=0.0.0.0
ENV PORT=8080
ENV NK_DB_PATH=/data/nk_academy.db
ENV PYTHONUNBUFFERED=1

RUN mkdir -p /data

VOLUME ["/data"]
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD python3 -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/api/health')"

CMD ["python3", "server.py"]
