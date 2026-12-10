const chatBox = document.getElementById('chat-box');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const clearBtn = document.getElementById('clear-btn');

let chatHistory = [];

function appendMessage(text, sender) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${sender}`;
  msgDiv.textContent = text;
  chatBox.appendChild(msgDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msgDiv;
}

async function sendMessage() {
  const prompt = userInput.value.trim();
  if (!prompt) return;

  appendMessage(prompt, 'user');
  userInput.value = '';
  sendBtn.disabled = true;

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
    sendBtn.disabled = false;
    userInput.focus();
  }
}

sendBtn.addEventListener('click', sendMessage);
userInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') sendMessage();
});

if (clearBtn) {
  clearBtn.addEventListener('click', () => {
    chatHistory = [];
    chatBox.innerHTML = '<div class="message bot">Xin chào! Mình là trợ lý AI. Bạn cần hỗ trợ, giải đáp hay trao đổi chủ đề gì cứ nhắn nhé.</div>';
  });
}