const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('message-input');
const messagesBox = document.getElementById('messages');
const clearBtn = document.getElementById('clear-btn');
const submitBtn = chatForm ? chatForm.querySelector('button[type="submit"]') : null;

let chatHistory = [];

function appendMessage(text, sender) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `msg ${sender}`;
  msgDiv.textContent = text;
  messagesBox.appendChild(msgDiv);
  messagesBox.scrollTop = messagesBox.scrollHeight;
  return msgDiv;
}

async function sendMessage(e) {
  if (e) e.preventDefault();

  const prompt = userInput.value.trim();
  if (!prompt) return;

  appendMessage(prompt, 'user');
  userInput.value = '';
  if (submitBtn) submitBtn.disabled = true;

  const loadingMsg = appendMessage('Đang suy nghĩ...', 'bot');

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, history: chatHistory })
    });

    const data = await response.json();

    if (!response.ok) {
      loadingMsg.textContent = 'Lỗi: ' + (data.error || 'Không thể kết nối máy chủ');
    } else {
      loadingMsg.textContent = data.reply;
      chatHistory.push({ role: 'user', parts: [{ text: prompt }] });
      chatHistory.push({ role: 'model', parts: [{ text: data.reply }] });
    }
  } catch (err) {
    loadingMsg.textContent = 'Lỗi kết nối mạng. Vui lòng thử lại.';
  } finally {
    if (submitBtn) submitBtn.disabled = false;
    userInput.focus();
  }
}

if (chatForm) {
  chatForm.addEventListener('submit', sendMessage);
}

if (clearBtn) {
  clearBtn.addEventListener('click', () => {
    chatHistory = [];
    messagesBox.innerHTML = '<div class="msg bot">Xin chào! Mình là trợ lý AI. Bạn cần hỗ trợ, giải đáp hay trao đổi chủ đề gì cứ nhắn nhé.</div>';
  });
}