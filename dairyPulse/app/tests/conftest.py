import pytest
import os
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Force testing DB
os.environ["TESTING"] = "1"

from app.main import app
from app.core.database import Base, get_db, engine
from app.core.security import get_password_hash
from app.models import Business, User, Product, RawMaterial, Customer, Supplier
import uuid

SessionTesting = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def db_session():
    session = SessionTesting()
    yield session
    session.close()

@pytest.fixture
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    del app.dependency_overrides[get_db]

@pytest.fixture
def test_data(db_session):
    # Setup Business A
    bA_id = str(uuid.uuid4())
    bA = Business(id=bA_id, business_name="Business A")
    db_session.add(bA)
    
    uA_id = str(uuid.uuid4())
    uA = User(id=uA_id, business_id=bA_id, name="User A", phone_email="a@a.com", hashed_password=get_password_hash("pass"), role="owner")
    db_session.add(uA)

    # Setup Business B
    bB_id = str(uuid.uuid4())
    bB = Business(id=bB_id, business_name="Business B")
    db_session.add(bB)
    
    uB_id = str(uuid.uuid4())
    uB = User(id=uB_id, business_id=bB_id, name="User B", phone_email="b@b.com", hashed_password=get_password_hash("pass"), role="owner")
    db_session.add(uB)
    
    # Add products/customers for A
    pA = Product(id=str(uuid.uuid4()), business_id=bA_id, name="Paneer", unit="kg", selling_price=300)
    mA = RawMaterial(id=str(uuid.uuid4()), business_id=bA_id, name="Milk", unit="L")
    cA = Customer(id=str(uuid.uuid4()), business_id=bA_id, name="Customer A")
    sA = Supplier(id=str(uuid.uuid4()), business_id=bA_id, name="Supplier A")
    db_session.add_all([pA, mA, cA, sA])
    
    db_session.commit()
    
    return {
        "bA": bA, "uA": uA, "bB": bB, "uB": uB,
        "pA": pA, "mA": mA, "cA": cA, "sA": sA
    }

@pytest.fixture
def token_a(client, test_data):
    res = client.post("/api/v1/auth/login", data={"username": "a@a.com", "password": "pass"})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]

@pytest.fixture
def token_b(client, test_data):
    res = client.post("/api/v1/auth/login", data={"username": "b@b.com", "password": "pass"})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]
