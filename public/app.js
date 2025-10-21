const apiBase = '/api/items';

async function fetchItems() {
  const res = await fetch(apiBase);
  return res.json();
}

async function createItem(payload) {
  const res = await fetch(apiBase, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload)
  });
  return res.json();
}

async function updateItem(id, payload) {
  const res = await fetch(`${apiBase}/${id}`, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload)
  });
  return res.json();
}

async function deleteItem(id) {
  const res = await fetch(`${apiBase}/${id}`, { method: 'DELETE' });
  return res.json();
}

/* UI logic */
const tableBody = document.querySelector('#items-table tbody');
const form = document.getElementById('create-form');
const nameInput = document.getElementById('name');
const descInput = document.getElementById('description');

const editModal = document.getElementById('editModal');
const editName = document.getElementById('edit-name');
const editDesc = document.getElementById('edit-description');
let editingId = null;

function render(items) {
  tableBody.innerHTML = '';
  items.forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${item.id}</td>
      <td>${escapeHtml(item.name)}</td>
      <td>${escapeHtml(item.description || '')}</td>
      <td>
        <button class="btn-edit" data-id="${item.id}">Edit</button>
        <button class="btn-delete" data-id="${item.id}">Delete</button>
      </td>`;
    tableBody.appendChild(tr);
  });

  // Attach handlers
  document.querySelectorAll('.btn-edit').forEach(b => {
    b.addEventListener('click', async (e) => {
      editingId = Number(e.target.dataset.id);
      const res = await fetch(`${apiBase}/${editingId}`);
      const item = await res.json();
      editName.value = item.name;
      editDesc.value = item.description;
      editModal.classList.remove('hidden');
    });
  });

  document.querySelectorAll('.btn-delete').forEach(b => {
    b.addEventListener('click', async (e) => {
      if (!confirm('Delete this item?')) return;
      const id = Number(e.target.dataset.id);
      await deleteItem(id);
      loadAndRender();
    });
  });
}

function escapeHtml(unsafe) {
  return (unsafe + '').replace(/[&<>"']/g, function(m) {
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]);
  });
}

async function loadAndRender() {
  const items = await fetchItems();
  render(items);
}

/* Create form handler */
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = { name: nameInput.value.trim(), description: descInput.value.trim() };
  if (!payload.name) return alert('Name is required');
  await createItem(payload);
  nameInput.value = '';
  descInput.value = '';
  loadAndRender();
});

/* Edit modal handlers */
document.getElementById('save-edit').addEventListener('click', async () => {
  if (!editingId) return;
  await updateItem(editingId, { name: editName.value.trim(), description: editDesc.value.trim() });
  editingId = null;
  editModal.classList.add('hidden');
  loadAndRender();
});
document.getElementById('cancel-edit').addEventListener('click', () => {
  editingId = null;
  editModal.classList.add('hidden');
});

/* Initial load */
loadAndRender();
