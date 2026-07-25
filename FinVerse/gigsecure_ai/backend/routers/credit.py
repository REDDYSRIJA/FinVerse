from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.services.ai_engine_service import AIEngineService

router = APIRouter(prefix="/credit", tags=["Credit Underwriting Engine"])

@router.get("/underwrite/{user_id}")
def underwrite_user_credit(user_id: str):
    """
    Runs XGBoost Credit Underwriting on user financial records retrieved via Account Aggregator.
    Returns Credit Score, Eligible Loan Amount, Interest Rate, Risk Level, SHAP Explanations.
    """
    ai_service = AIEngineService()
    return ai_service.evaluate_credit(user_id)

@router.post("/credit-score")
def evaluate_credit_score_post(user_id: str = Query("USR00001")):
    ai_service = AIEngineService()
    return ai_service.evaluate_credit(user_id)
