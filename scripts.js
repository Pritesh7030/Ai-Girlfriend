const API_BASE = "http://localhost:3001"; // change when deployed
const chatArea = document.getElementById('chat-area');
const messageInput = document.getElementById('message-input');
const sendButton = document.getElementById('send-button');
const callButton = document.getElementById('call-button');
const videoButton = document.getElementById('video-button');

// create avatar mouth element
const avatarEl = document.createElement('div');
avatarEl.style.position = 'fixed';
avatarEl.style.right = '20px';
avatarEl.style.bottom = '100px';
avatarEl.style.width = '120px';
avatarEl.style.height = '120px';
avatarEl.style.borderRadius = '12px';
avatarEl.style.background = 'linear-gradient(135deg,#ffe4f2,#ffd7ea)';
avatarEl.style.display = 'flex';
avatarEl.style.alignItems = 'center';
avatarEl.style.justifyContent = 'center';
avatarEl.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)';
avatarEl.innerHTML = '<div id="avatar-mouth"></div>';
document.body.appendChild(avatarEl);

// utility
function appendBubble(role, text) {
  const container = document.createElement('div');
  container.className = 'flex mb-4 ' + (role === 'user' ? 'justify-end' : '');
  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble ' + (role === 'user' ? 'user-bubble' : 'ava-bubble');
  bubble.innerHTML = `<p class="text-gray-800">${escapeHtml(text)}</p>`;
  container.appendChild(bubble);
  document.querySelector('#chat-area .container').appendChild(container);
  chatArea.scrollTop = chatArea.scrollHeight;
}
function escapeHtml(unsafe){ return unsafe.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

function showTyping(){
  const t = document.createElement('div');
  t.className = 'flex mb-4 typing-blob';
  t.innerHTML = `
    <div class="chat-bubble ava-bubble">
      <div class="typing-indicator">
        <div class="typing-dot" style="animation-delay: 0s"></div>
        <div class="typing-dot" style="animation-delay: 0.3s"></div>
        <div class="typing-dot" style="animation-delay: 0.6s"></div>
      </div>
    </div>`;
  document.querySelector('#chat-area .container').appendChild(t);
  chatArea.scrollTop = chatArea.scrollHeight;
  return t;
}

// play audio blob with simple lip-sync
async function playAudioBlob(blob){
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  const mouth = document.getElementById('avatar-mouth');
  audio.addEventListener('play', () => {
    mouth.style.transform = 'scaleY(1.6)';
    window._ava_mouthInterval = setInterval(()=> {
      mouth.style.transform = mouth.style.transform === 'scaleY(1.6)' ? 'scaleY(1)' : 'scaleY(1.6)';
    }, 160);
  });
  audio.addEventListener('ended', () => {
    clearInterval(window._ava_mouthInterval);
    mouth.style.transform = 'scaleY(1)';
  });
  await audio.play();
}

async function handleConversation(userMessage){
  appendBubble('user', userMessage);
  const typingEl = showTyping();

  // 1) chat -> OpenAI
  let replyText = 'मला तुझं म्हणणं समजलं नाही.';
  try {
    const chatRes = await fetch(API_BASE + '/chat', {
      method:'POST', headers:{'Content-Type':'application/json','x-api-key':localStorage.getItem('ava_token')||''},
      body: JSON.stringify({ message: userMessage, sessionId: localStorage.getItem('ava_session')||'anon' })
    });
    const chatJson = await chatRes.json();
    if (chatJson?.text) replyText = chatJson.text;
  } catch(err){ console.error('Chat error', err); replyText = 'सर्व्हरशी संपर्क साधण्यास अक्षम.'; }

  // remove typing
  typingEl.remove();
  appendBubble('ava', replyText);

  // 2) tts -> server, play
  try {
    const ttsRes = await fetch(API_BASE + '/tts', {
      method:'POST', headers:{'Content-Type':'application/json','x-api-key':localStorage.getItem('ava_token')||''},
      body: JSON.stringify({ text: replyText, voice: 'mr-IN-Wavenet-A', languageCode: 'mr-IN' })
    });
    if (!ttsRes.ok) throw new Error('TTS failed');
    const audioBlob = await ttsRes.blob();
    await playAudioBlob(audioBlob);
  } catch(err) {
    console.error('TTS playback error', err);
    // fallback to browser TTS
    try {
      const utter = new SpeechSynthesisUtterance(replyText);
      utter.lang = 'mr-IN';
      window.speechSynthesis.speak(utter);
    } catch(e){ console.error('Fallback TTS failed', e); }
  }
}

function sendMessage(){
  const message = messageInput.value.trim();
  if (!message) return;
  messageInput.value = '';
  handleConversation(message);
}

sendButton.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e)=>{ if (e.key==='Enter') sendMessage(); });

callButton.addEventListener('click', ()=> appendBubble('ava', "📞 अरे! तू मला call करत आहेस? मी excited आहे... 💖"));
videoButton.addEventListener('click', ()=> appendBubble('ava', "🎥 Video call सुरू का? मी थोडी shy आहे पण तू मला खुश करशील म्हणून ठीक आहे!"));

messageInput.focus();
