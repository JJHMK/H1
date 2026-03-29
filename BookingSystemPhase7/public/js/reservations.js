document.addEventListener('DOMContentLoaded', () => {
    const API_URL = '/api/reservations';
    
    // Form and UI elements
    const form = document.getElementById('reservationForm');
    const idInput = document.getElementById('reservationId');
    const resourceIdInput = document.getElementById('resourceId');
    const userIdInput = document.getElementById('userId');
    const startTimeInput = document.getElementById('startTime');
    const endTimeInput = document.getElementById('endTime');
    const noteInput = document.getElementById('note');
    const statusSelect = document.getElementById('status');
    const messageArea = document.getElementById('formMessage');
    const listArea = document.getElementById('reservationList');
    const cancelBtn = document.getElementById('cancelBtn');

    // Get token and set headers for authentication
    const token = localStorage.getItem('token'); 
    const apiHeaders = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };

    // Load reservations when the page opens
    fetchReservations();

    // --- Create & Update (Submit Form) ---
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const startIso = new Date(startTimeInput.value).toISOString();
        const endIso = new Date(endTimeInput.value).toISOString();

        // The backend req.body expects camelCase, so this stays the same
        const payload = {
            resourceId: parseInt(resourceIdInput.value, 10),
            userId: parseInt(userIdInput.value, 10),
            startTime: startIso,
            endTime: endIso,
            note: noteInput.value,
            status: statusSelect.value
        };

        const editId = idInput.value;
        const method = editId ? 'PUT' : 'POST';
        const url = editId ? `${API_URL}/${editId}` : API_URL;

        try {
            const response = await fetch(url, {
                method: method,
                headers: apiHeaders,
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showMessage(`Reservation successfully ${editId ? 'updated' : 'created'}!`, 'success');
                resetForm();
                fetchReservations(); 
            } else {
                const errorData = await response.json();
                showMessage(`Error: ${errorData.error || 'Action failed'}`, 'error');
            }
        } catch (error) {
            showMessage('Network error occurred.', 'error');
        }
    });

    // --- Read (List all reservations) ---
    async function fetchReservations() {
        try {
            const response = await fetch(API_URL, { headers: apiHeaders }); 
            if (!response.ok) throw new Error('Failed to load reservations');
            
            const json = await response.json();
            
            // FIX 1: Access the .data property from the backend response
            renderList(json.data);
        } catch (error) {
            listArea.innerHTML = `<p class="text-sm text-red-500">${error.message}</p>`;
        }
    }

    // --- Render List to the Sidebar ---
    function renderList(reservations) {
        listArea.innerHTML = '';
        
        if (!reservations || reservations.length === 0) {
            listArea.innerHTML = '<p class="text-sm text-black/50">No reservations found.</p>';
            return;
        }

        reservations.forEach(res => {
            // FIX 2: Use snake_case (start_time, end_time, resource_id, user_id)
            const startDisplay = new Date(res.start_time).toLocaleString();
            const endDisplay = new Date(res.end_time).toLocaleString();

            const div = document.createElement('div');
            div.className = 'flex flex-col gap-2 rounded-2xl border border-black/10 p-4 transition-all hover:border-brand-blue/30 bg-white';
            
            div.innerHTML = `
                <div>
                    <p class="font-semibold text-sm">Resource ${res.resource_id} (User ${res.user_id})</p>
                    <p class="text-xs text-black/60">${startDisplay} - ${endDisplay}</p>
                    <p class="text-xs text-black/60 mt-1"><span class="font-medium">Note:</span> ${res.note || 'None'}</p>
                    <span class="mt-2 inline-block rounded-full bg-black/5 px-2 py-0.5 text-xs font-medium text-black/70">${res.status}</span>
                </div>
                <div class="mt-2 flex gap-3 border-t border-black/5 pt-2">
                    <button type="button" class="edit-btn text-xs font-semibold text-brand-blue hover:underline" data-id="${res.id}">Edit</button>
                    <button type="button" class="delete-btn text-xs font-semibold text-brand-primary hover:underline" data-id="${res.id}">Delete</button>
                </div>
            `;
            listArea.appendChild(div);
        });

        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => loadReservationForEdit(e.target.dataset.id));
        });
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => deleteReservation(e.target.dataset.id));
        });
    }

    // --- Load into Form for Editing ---
    async function loadReservationForEdit(id) {
        try {
            const response = await fetch(`${API_URL}/${id}`, { headers: apiHeaders });
            if (!response.ok) throw new Error('Failed to fetch reservation');
            
            const json = await response.json();
            const res = json.data; // FIX 1 applied here too
            
            idInput.value = res.id;
            resourceIdInput.value = res.resource_id; // FIX 2 applied here
            userIdInput.value = res.user_id;         // FIX 2 applied here
            noteInput.value = res.note;
            statusSelect.value = res.status;
            
            const formatForInput = (isoString) => {
                if (!isoString) return '';
                const date = new Date(isoString);
                date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
                return date.toISOString().slice(0, 16);
            };

            startTimeInput.value = formatForInput(res.start_time); // FIX 2 applied here
            endTimeInput.value = formatForInput(res.end_time);     // FIX 2 applied here

            cancelBtn.classList.remove('hidden');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (error) {
            showMessage(error.message, 'error');
        }
    }

    // --- Delete Reservation ---
    async function deleteReservation(id) {
        if (!confirm('Are you sure you want to delete this reservation?')) return;

        try {
            const response = await fetch(`${API_URL}/${id}`, { 
                method: 'DELETE',
                headers: apiHeaders 
            });

            if (response.ok) {
                showMessage('Reservation deleted.', 'success');
                if (idInput.value === id) resetForm(); 
                fetchReservations();
            } else {
                showMessage('Failed to delete.', 'error');
            }
        } catch (error) {
            showMessage('Network error occurred.', 'error');
        }
    }

    // --- Helper Functions ---
    cancelBtn.addEventListener('click', resetForm);

    function resetForm() {
        form.reset();
        idInput.value = '';
        cancelBtn.classList.add('hidden');
    }

    function showMessage(text, type) {
        messageArea.textContent = text;
        messageArea.className = `mt-6 rounded-2xl border px-4 py-3 text-sm ${type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`;
        messageArea.classList.remove('hidden');
        setTimeout(() => messageArea.classList.add('hidden'), 5000);
    }
});