from langgraph.graph import StateGraph, END
from app.langgraph.state import ComplaintGraphState
from app.langgraph.nodes import (
    intent_detector_node,
    document_extractor_node,
    complaint_extractor_node,
    schema_validator_node,
    risk_assessment_node,
    database_updater_node,
    assistant_response_node
)

def build_complaint_graph():
    builder = StateGraph(ComplaintGraphState)
    
    # Add Nodes
    builder.add_node("intent_detector", intent_detector_node)
    builder.add_node("document_extractor", document_extractor_node)
    builder.add_node("complaint_extractor", complaint_extractor_node)
    builder.add_node("schema_validator", schema_validator_node)
    builder.add_node("risk_assessment", risk_assessment_node)
    builder.add_node("database_updater", database_updater_node)
    builder.add_node("assistant_response", assistant_response_node)
    
    # Define Edges
    builder.set_entry_point("intent_detector")
    builder.add_edge("intent_detector", "document_extractor")
    builder.add_edge("document_extractor", "complaint_extractor")
    builder.add_edge("complaint_extractor", "schema_validator")
    builder.add_edge("schema_validator", "risk_assessment")
    builder.add_edge("risk_assessment", "database_updater")
    builder.add_edge("database_updater", "assistant_response")
    builder.add_edge("assistant_response", END)
    
    return builder.compile()

complaint_graph = build_complaint_graph()
