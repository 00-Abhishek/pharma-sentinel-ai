def test_health_endpoint(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_create_and_get_complaint(client):
    payload = {
        "product_name": "Test Medicine 50mg",
        "batch_number": "BATCH-TEST-100",
        "defect_category": "Contamination",
        "description": "Observed particulate matter in test vial.",
        "customer_name": "General Hospital"
    }
    create_res = client.post("/api/v1/complaints", json=payload)
    assert create_res.status_code == 201
    data = create_res.json()
    assert data["product_name"] == "Test Medicine 50mg"
    assert data["batch_number"] == "BATCH-TEST-100"
    assert "id" in data
    
    complaint_id = data["id"]
    get_res = client.get(f"/api/v1/complaints/{complaint_id}")
    assert get_res.status_code == 200
    assert get_res.json()["tracking_number"] == data["tracking_number"]
