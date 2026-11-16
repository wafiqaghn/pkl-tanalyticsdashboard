FROM python:3.12-slim
WORKDIR /app
COPY pyproject.toml ./
# Install the runtime dependency set directly. The application is bind-mounted
# during development, so building the local package is unnecessary here.
RUN pip install --no-cache-dir "fastapi>=0.115,<1" "uvicorn[standard]>=0.30,<1" "sqlalchemy>=2.0,<3" "psycopg[binary]>=3.2,<4" "pydantic-settings>=2.6,<3" "oracledb>=2.5,<4" "pytest>=8,<9" \
    "numpy" "pandas" "scikit-learn" "matplotlib" "seaborn" "joblib" "ipython" "packaging"
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu "torch==2.10.0+cpu"
RUN pip install --no-cache-dir "transformers==4.57.6" "accelerate==1.15.0"
COPY . .
