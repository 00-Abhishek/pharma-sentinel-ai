import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { ChatMessage, ChatState } from '../types/chat';
import { chatApi, ModelOption } from '../services/chatApi';

const getStoredSessionId = () => {
  let id = localStorage.getItem('pharma_session_id');
  if (!id) {
    id = `session-${Math.random().toString(36).substring(2, 9)}`;
    localStorage.setItem('pharma_session_id', id);
  }
  return id;
};

export interface ExtendedChatState extends ChatState {
  availableModels: ModelOption[];
  selectedModelId: string;
  customApiKey: string;
}

const defaultModels: ModelOption[] = [
  {
    id: 'offline:rule-engine',
    name: '⚡ On-Device Deterministic Rule Engine (Instant 0.1s / No API / Offline)',
    provider: 'offline',
    model_name: 'rule-engine-v1',
    is_local: true,
  },
  {
    id: 'ollama:gemma4:31b',
    name: '💻 On-Device: gemma4:31b (Ollama 19GB)',
    provider: 'ollama',
    model_name: 'gemma4:31b',
    is_local: true,
  },
  {
    id: 'ollama:qwen2.5-coder:32b',
    name: '💻 On-Device: qwen2.5-coder:32b (Ollama 19GB)',
    provider: 'ollama',
    model_name: 'qwen2.5-coder:32b',
    is_local: true,
  },
  {
    id: 'groq:llama-3.3-70b-versatile',
    name: '☁️ Cloud Groq: llama-3.3-70b-versatile (Custom API Key)',
    provider: 'groq',
    model_name: 'llama-3.3-70b-versatile',
    is_local: false,
  },
];

const initialState: ExtendedChatState = {
  sessionId: getStoredSessionId(),
  messages: [],
  availableModels: defaultModels,
  selectedModelId: 'offline:rule-engine',
  customApiKey: '',
  isLoading: false,
  error: null,
};

export const fetchModels = createAsyncThunk('chat/fetchModels', async () => {
  return await chatApi.getModels();
});

export const fetchChatHistory = createAsyncThunk('chat/fetchHistory', async (sessionId: string) => {
  return await chatApi.getHistory(sessionId);
});

export const sendChatMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ message, complaintId, documentId }: { message: string; complaintId?: string; documentId?: string }, { getState }) => {
    const state = getState() as { chat: ExtendedChatState };
    const currentModelObj = state.chat.availableModels.find((m) => m.id === state.chat.selectedModelId);

    return await chatApi.sendMessage({
      session_id: state.chat.sessionId,
      message,
      complaint_id: complaintId,
      document_id: documentId,
      provider: currentModelObj?.provider || 'offline',
      model_name: currentModelObj?.model_name || 'rule-engine-v1',
      api_key: state.chat.customApiKey || undefined,
    });
  }
);

export const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setSelectedModelId: (state, action: PayloadAction<string>) => {
      state.selectedModelId = action.payload;
    },
    setCustomApiKey: (state, action: PayloadAction<string>) => {
      state.customApiKey = action.payload;
    },
    addMessage: (state, action: PayloadAction<ChatMessage>) => {
      state.messages.push(action.payload);
    },
    clearChat: (state) => {
      state.messages = [];
      const newSession = `session-${Math.random().toString(36).substring(2, 9)}`;
      state.sessionId = newSession;
      localStorage.setItem('pharma_session_id', newSession);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchModels.fulfilled, (state, action) => {
        if (action.payload && action.payload.length > 0) {
          // Merge: server-detected models take priority; keep defaults not already present
          const serverIds = new Set(action.payload.map((m: any) => m.id));
          const extras = state.availableModels.filter((m) => !serverIds.has(m.id));
          state.availableModels = [...action.payload, ...extras];
        }
        // If no models detected keep the defaultModels unchanged
      })
      .addCase(fetchChatHistory.fulfilled, (state, action) => {
        if (action.payload && Array.isArray(action.payload) && action.payload.length > 0) {
          state.messages = action.payload.map((item: any) => ({
            id: item.id,
            sender: item.role === 'user' ? 'user' : 'assistant',
            content: item.content,
            timestamp: item.created_at || new Date().toISOString(),
            intent: item.metadata_json?.intent,
            extracted_complaint: item.metadata_json?.extracted_fields,
            risk_assessment: item.metadata_json?.risk_assessment,
          }));
        } else if (state.messages.length === 0) {
          state.messages = [
            {
              id: 'welcome-msg',
              sender: 'assistant',
              content: '⚡ **Active Mode: On-Device Deterministic Rule Engine**\n\n• Upload a complaint document (PDF/DOCX/EML) or type a message below to extract quality defect details and auto-populate the complaint form.',
              timestamp: new Date().toISOString(),
            },
          ];
        }
      })
      .addCase(fetchChatHistory.rejected, (state) => {
        // History fetch failed — show welcome message if chat is empty
        if (state.messages.length === 0) {
          state.messages = [
            {
              id: 'welcome-msg',
              sender: 'assistant',
              content: '⚡ **Active Mode: On-Device Deterministic Rule Engine**\n\n• Upload a complaint document (PDF/DOCX/EML) or type a message to get started.',
              timestamp: new Date().toISOString(),
            },
          ];
        }
      })
      .addCase(sendChatMessage.pending, (state, action) => {
        state.isLoading = true;
        state.error = null;
        state.messages.push({
          id: `msg-${Date.now()}`,
          sender: 'user',
          content: action.meta.arg.message,
          timestamp: new Date().toISOString(),
        });
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.isLoading = false;
        state.messages.push({
          id: `asst-${Date.now()}`,
          sender: 'assistant',
          content: action.payload.assistant_message,
          timestamp: new Date().toISOString(),
          intent: action.payload.intent,
          extracted_complaint: action.payload.extracted_complaint,
          risk_assessment: action.payload.risk_assessment,
        });
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Model loading error.';
        state.messages.push({
          id: `err-${Date.now()}`,
          sender: 'assistant',
          content: `⚠️ **Inference Exception**: ${action.error.message || 'Unable to reach backend model service.'}`,
          timestamp: new Date().toISOString(),
        });
      });
  },
});

export const { setSelectedModelId, setCustomApiKey, addMessage, clearChat } = chatSlice.actions;
export default chatSlice.reducer;
