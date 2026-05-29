/* ==========================================================================
   TCB CRM - KANBAN TASKS MODULE
   ========================================================================== */

const TasksModule = {
    init: function() {
        this.renderKanbanBoard();
        this.registerDragAndDrop();
        this.populateCustomerSelector();
    },
    
    renderKanbanBoard: function() {
        const tasks = window.CRMData.getTasks();
        const stages = ["Tiếp cận", "Tư vấn", "Thẩm định", "Hoàn thành"];
        
        // Reset columns
        const containers = {
            "Tiếp cận": document.getElementById('kanban-tiepcan'),
            "Tư vấn": document.getElementById('kanban-tuvan'),
            "Thẩm định": document.getElementById('kanban-thamdinh'),
            "Hoàn thành": document.getElementById('kanban-hoanthanh')
        };
        
        const counts = {
            "Tiếp cận": document.getElementById('count-tiepcan'),
            "Tư vấn": document.getElementById('count-tuvan'),
            "Thẩm định": document.getElementById('count-thamdinh'),
            "Hoàn thành": document.getElementById('count-hoanthanh')
        };
        
        // Clear all containers
        stages.forEach(stage => {
            if (containers[stage]) {
                containers[stage].innerHTML = '';
            }
        });
        
        // Group tasks by stage
        const grouped = { "Tiếp cận": [], "Tư vấn": [], "Thẩm định": [], "Hoàn thành": [] };
        tasks.forEach(t => {
            if (grouped[t.stage] !== undefined) {
                grouped[t.stage].push(t);
            }
        });
        
        // Render counts and cards
        stages.forEach(stage => {
            const list = grouped[stage];
            if (counts[stage]) counts[stage].innerText = list.length;
            
            const container = containers[stage];
            if (!container) return;
            
            if (list.length === 0) {
                container.innerHTML = `<div class="kanban-empty-placeholder" style="border: 2px dashed var(--border-color); border-radius: var(--border-radius-md); padding:20px; text-align:center; color:var(--text-muted); font-size:0.75rem;">Không có công việc</div>`;
                return;
            }
            
            list.forEach(task => {
                const card = document.createElement('div');
                card.className = 'kanban-card';
                card.setAttribute('draggable', 'true');
                card.setAttribute('data-id', task.id);
                
                // Priority color indicator
                let priorityBadge = 'badge-blue';
                if (task.priority === 'Cao') priorityBadge = 'badge-red';
                else if (task.priority === 'Trung bình') priorityBadge = 'badge-warning';
                
                // Short initials for avatar
                const initials = task.name.split(' ').slice(-2).map(n => n[0]).join('').toUpperCase();
                
                // Expected Value formatted
                const valueFormatted = task.value > 0 ? `${(task.value / 1000000).toLocaleString('vi-VN')} Trđ` : '0 đ';
                
                // Format due date
                const dueObj = new Date(task.due);
                const dueStr = `${dueObj.getDate()}/${dueObj.getMonth() + 1}`;
                
                card.innerHTML = `
                    <div class="kanban-card-header">
                        <span class="badge ${priorityBadge}">${task.priority}</span>
                        <span class="kanban-card-value" title="Giá trị dự kiến">${valueFormatted}</span>
                    </div>
                    <div class="kanban-card-title">${task.title}</div>
                    <p class="kanban-card-desc">${task.description || 'Không có mô tả chi tiết.'}</p>
                    <div class="kanban-card-footer">
                        <div class="kanban-card-rm">
                            <div class="kanban-card-avatar" title="RM: ${task.rm}">${initials}</div>
                            <span>${task.name}</span>
                        </div>
                        <span>Hạn: ${dueStr}</span>
                    </div>
                `;
                
                // Click card to edit/details
                card.addEventListener('click', () => {
                    this.showEditTaskModal(task.id);
                });
                
                container.appendChild(card);
            });
        });
        
        this.registerDragAndDrop(); // bind dragstart to new elements
    },
    
    registerDragAndDrop: function() {
        const cards = document.querySelectorAll('.kanban-card');
        const columns = document.querySelectorAll('.kanban-column');
        
        cards.forEach(card => {
            card.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', card.getAttribute('data-id'));
                card.style.opacity = '0.5';
            });
            
            card.addEventListener('dragend', () => {
                card.style.opacity = '1';
            });
        });
        
        columns.forEach(col => {
            col.addEventListener('dragover', (e) => {
                e.preventDefault();
                col.style.backgroundColor = 'rgba(255, 255, 255, 0.04)';
            });
            
            col.addEventListener('dragleave', () => {
                col.style.backgroundColor = '';
            });
            
            col.addEventListener('drop', (e) => {
                e.preventDefault();
                col.style.backgroundColor = '';
                
                const taskId = e.dataTransfer.getData('text/plain');
                const newStage = col.getAttribute('data-status');
                
                if (taskId && newStage) {
                    window.CRMData.updateTaskStage(taskId, newStage);
                    this.renderKanbanBoard();
                    
                    // Update dashboard if needed
                    if (window.DashboardModule && window.App.currentTab === 'dashboard') {
                        window.DashboardModule.init();
                    }
                }
            });
        });
    },
    
    populateCustomerSelector: function() {
        const customers = window.CRMData.getCustomers();
        const select = document.getElementById('task-cust-cif');
        if (select) {
            select.innerHTML = '<option value="" disabled selected>-- Chọn khách hàng liên quan --</option>';
            customers.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.cif;
                opt.innerText = `${c.name} - CIF: ${c.cif}`;
                select.appendChild(opt);
            });
        }
    },
    
    showAddTaskModal: function() {
        const modal = document.getElementById('task-modal-backdrop');
        const form = document.getElementById('task-form');
        form.reset();
        
        document.getElementById('task-modal-title').innerText = "Thêm cơ hội / Nhiệm vụ mới";
        document.getElementById('task-id-hidden').value = "";
        document.getElementById('task-stage').value = "Tiếp cận";
        document.getElementById('task-due').value = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10); // +7 days
        
        this.populateCustomerSelector();
        modal.classList.remove('hidden');
    },
    
    showEditTaskModal: function(taskId) {
        const modal = document.getElementById('task-modal-backdrop');
        const form = document.getElementById('task-form');
        form.reset();
        
        const task = window.CRMData.getTasks().find(t => t.id === taskId);
        if (task) {
            document.getElementById('task-modal-title').innerText = "Cập nhật cơ hội / Nhiệm vụ";
            document.getElementById('task-id-hidden').value = task.id;
            
            this.populateCustomerSelector();
            
            document.getElementById('task-cust-cif').value = task.cif;
            document.getElementById('task-title').value = task.title;
            document.getElementById('task-stage').value = task.stage;
            document.getElementById('task-priority').value = task.priority;
            document.getElementById('task-value').value = task.value;
            document.getElementById('task-due').value = task.due;
            document.getElementById('task-description').value = task.description || "";
            
            modal.classList.remove('hidden');
        }
    },
    
    handleSaveTask: function(formData) {
        const hiddenId = formData.get('task_id_hidden');
        const cif = formData.get('cif');
        const title = formData.get('title');
        const stage = formData.get('stage');
        const priority = formData.get('priority');
        const value = parseFloat(formData.get('value')) || 0;
        const due = formData.get('due');
        const description = formData.get('description');
        
        const customer = window.CRMData.getCustomers().find(c => c.cif === cif);
        if (!customer) {
            alert("Vui lòng chọn khách hàng hợp lệ.");
            return;
        }
        
        const taskData = {
            id: hiddenId || `TSK${Math.floor(100 + Math.random() * 900).toString()}`,
            cif: cif,
            name: customer.name,
            title: title,
            stage: stage,
            priority: priority,
            value: value,
            due: due,
            rm: "Trần Minh Hoàng",
            description: description
        };
        
        if (hiddenId) {
            window.CRMData.updateTask(taskData);
        } else {
            window.CRMData.addTask(taskData);
        }
        
        // Hide Modal
        document.getElementById('task-modal-backdrop').classList.add('hidden');
        this.renderKanbanBoard();
        
        // Update dashboard if needed
        if (window.DashboardModule && window.App.currentTab === 'dashboard') {
            window.DashboardModule.init();
        }
    }
};

window.TasksModule = TasksModule;
