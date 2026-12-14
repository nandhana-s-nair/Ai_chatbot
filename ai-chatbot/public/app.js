// MOCK authentication: accounts live in this browser's localStorage.
// Good enough for a demo, not for real users.
const $ = (id) => document.getElementById(id);
let signupMode = false;
let history = [];
let chatId = 0; // changes on clear/logout so late replies are ignored

const getUsers = () => JSON.parse(localStorage.getItem('users') || '{}');
const currentUser = () => localStorage.getItem('session');

async function hash(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function render() {
  const user = currentUser();
  $('auth').hidden = !!user;
  $('chat').hidden = !user;
  if (user) {
    $('who').textContent = `Signed in as ${user}`;
    resetChat();
  }
}

function resetChat() {
  chatId++;
  history = [];
  $('messages').replaceChildren();
  $('send').disabled = false;
  addMessage('assistant', 'Hi! Ask me anything.');
}

function addMessage(type, text) {
  const div = document.createElement('div');
  div.className = `msg ${type}`;
  div.textContent = text; // textContent prevents HTML injection
  $('messages').append(div);
  $('messages').scrollTop = $('messages').scrollHeight;
  return div;
}

$('switch-mode').onclick = () => {
  signupMode = !signupMode;
  $('auth-subtitle').textContent = signupMode ? 'Create your account' : 'Log in to start chatting';
  $('auth-submit').textContent = signupMode ? 'Sign up' : 'Log in';
  $('switch-text').textContent = signupMode ? 'Have an account?' : 'No account?';
  $('switch-mode').textContent = signupMode ? 'Log in' : 'Sign up';
  $('auth-error').textContent = '';
};

$('auth-form').onsubmit = async (e) => {
  e.preventDefault();
  const name = $('username').value.trim().toLowerCase();
  const passwordHash = await hash($('password').value);
  const users = getUsers();
  const exists = Object.hasOwn(users, name);

  if (name.length < 3) return ($('auth-error').textContent = 'Username needs at least 3 characters.');
  if (signupMode) {
    if (exists) return ($('auth-error').textContent = 'That username is taken.');
    users[name] = passwordHash;
    localStorage.setItem('users', JSON.stringify(users));
  } else if (!exists || users[name] !== passwordHash) {
    return ($('auth-error').textContent = 'Wrong username or password.');
  }
  localStorage.setItem('session', name);
  $('auth-form').reset();
  $('auth-error').textContent = '';
  if (signupMode) $('switch-mode').click(); // next visit shows Log in
  render();
};

$('logout').onclick = () => {
  localStorage.removeItem('session');
  chatId++;
  history = [];
  $('messages').replaceChildren();
  render();
};

$('clear').onclick = resetChat;

$('prompt').onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $('chat-form').requestSubmit();
  }
};

$('chat-form').onsubmit = async (e) => {
  e.preventDefault();
  if (!currentUser()) return render();
  const text = $('prompt').value.trim();
  if (!text || $('send').disabled) return;

  const id = chatId;
  $('prompt').value = '';
  $('send').disabled = true;
  addMessage('user', text);
  const messages = [...history, { role: 'user', content: text }].slice(-11);
  const pending = addMessage('assistant', 'Thinking...');

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    if (id !== chatId) return;
    pending.textContent = data.reply;
    history = [...messages, { role: 'assistant', content: data.reply }];
  } catch (err) {
    if (id !== chatId) return;
    pending.className = 'msg error';
    pending.textContent = `Error: ${err.message}`;
  }
  $('send').disabled = false;
  $('messages').scrollTop = $('messages').scrollHeight;
};

render();
