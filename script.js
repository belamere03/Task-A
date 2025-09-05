// Task Manager Application
class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.currentEditingId = null;
        this.searchTerm = '';
        this.sortBy = 'date-desc';
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.renderTasks();
        this.updateCounts();
        this.setMinDate();
    }
    
    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.setActiveFilter(e.target.closest('.nav-link'));
            });
        });
        
        // Mobile menu
        document.getElementById('mobileMenuBtn').addEventListener('click', () => {
            document.querySelector('.sidebar').classList.toggle('active');
        });
        
        // Add task button
        document.getElementById('addTaskBtn').addEventListener('click', () => {
            this.openTaskModal();
        });
        
        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.searchTerm = e.target.value.toLowerCase();
            this.renderTasks();
        });
        
        // Sort
        document.getElementById('sortTasks').addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.renderTasks();
        });
        
        // Form submission
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTask();
        });
        
        // Modal close
        document.getElementById('taskModal').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.closeTaskModal();
            }
        });
        
        // Close sidebar on outside click (mobile)
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                const sidebar = document.querySelector('.sidebar');
                const mobileMenuBtn = document.getElementById('mobileMenuBtn');
                
                if (!sidebar.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                    sidebar.classList.remove('active');
                }
            }
        });
    }
    
    setMinDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('taskDueDate').setAttribute('min', today);
    }
    
    setActiveFilter(linkElement) {
        // Remove active class from all links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        
        // Add active class to clicked link
        linkElement.classList.add('active');
        
        // Set current filter
        this.currentFilter = linkElement.getAttribute('data-filter');
        
        // Update header title
        const title = linkElement.textContent.trim().split(' ')[0];
        document.getElementById('currentView').textContent = title + ' Tasks';
        
        // Render tasks
        this.renderTasks();
    }
    
    openTaskModal(taskId = null) {
        this.currentEditingId = taskId;
        const modal = document.getElementById('taskModal');
        const modalTitle = document.getElementById('modalTitle');
        const saveBtn = document.getElementById('saveTaskBtn');
        
        if (taskId) {
            const task = this.tasks.find(t => t.id === taskId);
            if (task) {
                modalTitle.textContent = 'Edit Task';
                saveBtn.textContent = 'Update Task';
                this.populateForm(task);
            }
        } else {
            modalTitle.textContent = 'Add New Task';
            saveBtn.textContent = 'Save Task';
            this.resetForm();
        }
        
        modal.classList.add('active');
        document.getElementById('taskTitle').focus();
    }
    
    closeTaskModal() {
        const modal = document.getElementById('taskModal');
        modal.classList.remove('active');
        this.currentEditingId = null;
        this.resetForm();
    }
    
    populateForm(task) {
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description || '';
        document.getElementById('taskCategory').value = task.category;
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskStatus').value = task.status;
        document.getElementById('taskDueDate').value = task.dueDate || '';
    }
    
    resetForm() {
        document.getElementById('taskForm').reset();
        document.getElementById('taskPriority').value = 'medium';
        document.getElementById('taskCategory').value = 'personal';
        document.getElementById('taskStatus').value = 'todo';
    }
    
    saveTask() {
        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const category = document.getElementById('taskCategory').value;
        const priority = document.getElementById('taskPriority').value;
        const status = document.getElementById('taskStatus').value;
        const dueDate = document.getElementById('taskDueDate').value;
        
        if (!title) {
            alert('Please enter a task title');
            return;
        }
        
        const taskData = {
            title,
            description,
            category,
            priority,
            status,
            dueDate,
            updatedAt: new Date().toISOString()
        };
        
        if (this.currentEditingId) {
            // Update existing task
            const taskIndex = this.tasks.findIndex(t => t.id === this.currentEditingId);
            if (taskIndex !== -1) {
                this.tasks[taskIndex] = { ...this.tasks[taskIndex], ...taskData };
            }
        } else {
            // Create new task
            const newTask = {
                id: this.generateId(),
                ...taskData,
                createdAt: new Date().toISOString()
            };
            this.tasks.unshift(newTask);
        }
        
        this.saveTasks();
        this.renderTasks();
        this.updateCounts();
        this.closeTaskModal();
        
        // Show success message
        this.showNotification(this.currentEditingId ? 'Task updated successfully!' : 'Task created successfully!');
    }
    
    deleteTask(taskId) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(task => task.id !== taskId);
            this.saveTasks();
            this.renderTasks();
            this.updateCounts();
            this.showNotification('Task deleted successfully!');
        }
    }
    
    toggleTaskStatus(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            // Cycle through statuses: todo -> in-progress -> done -> todo
            const statusCycle = {
                'todo': 'in-progress',
                'in-progress': 'done',
                'done': 'todo'
            };
            
            task.status = statusCycle[task.status];
            task.updatedAt = new Date().toISOString();
            
            this.saveTasks();
            this.renderTasks();
            this.updateCounts();
        }
    }
    
    renderTasks() {
        const taskList = document.getElementById('taskList');
        const emptyState = document.getElementById('emptyState');
        
        let filteredTasks = this.filterTasks();
        filteredTasks = this.searchTasks(filteredTasks);
        filteredTasks = this.sortTasks(filteredTasks);
        
        if (filteredTasks.length === 0) {
            taskList.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }
        
        taskList.style.display = 'grid';
        emptyState.style.display = 'none';
        
        taskList.innerHTML = filteredTasks.map(task => this.createTaskCard(task)).join('');
        
        // Add event listeners to task cards
        this.bindTaskEvents();
    }
    
    createTaskCard(task) {
        const dueDate = task.dueDate ? new Date(task.dueDate) : null;
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        
        let dueDateClass = '';
        let dueDateText = '';
        
        if (dueDate) {
            if (dueDate < today && task.status !== 'done') {
                dueDateClass = 'overdue';
                dueDateText = 'Overdue';
            } else if (dueDate.toDateString() === today.toDateString() && task.status !== 'done') {
                dueDateClass = 'due-soon';
                dueDateText = 'Due Today';
            } else if (dueDate.toDateString() === tomorrow.toDateString() && task.status !== 'done') {
                dueDateClass = 'due-soon';
                dueDateText = 'Due Tomorrow';
            } else {
                dueDateText = this.formatDate(dueDate);
            }
        }
        
        const statusIcons = {
            'todo': 'fas fa-circle',
            'in-progress': 'fas fa-spinner',
            'done': 'fas fa-check-circle'
        };
        
        const priorityBadgeClass = `badge-priority-${task.priority}`;
        const statusBadgeClass = `badge-status-${task.status}`;
        const completedClass = task.status === 'done' ? 'completed' : '';
        
        return `
            <div class="task-card ${completedClass} fade-in" data-id="${task.id}">
                <div class="task-header">
                    <div>
                        <div class="task-title">${this.escapeHtml(task.title)}</div>
                        ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
                    </div>
                    <div class="task-actions">
                        <button class="task-action-btn edit" onclick="taskManager.openTaskModal('${task.id}')" title="Edit Task">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="task-action-btn delete" onclick="taskManager.deleteTask('${task.id}')" title="Delete Task">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                
                <div class="task-meta">
                    <div class="task-badges">
                        <span class="badge badge-category">${this.capitalizeFirst(task.category)}</span>
                        <span class="badge ${priorityBadgeClass}">${this.capitalizeFirst(task.priority)}</span>
                        <button class="badge badge-status ${statusBadgeClass}" onclick="taskManager.toggleTaskStatus('${task.id}')" title="Click to change status">
                            <i class="${statusIcons[task.status]}"></i>
                            ${this.formatStatus(task.status)}
                        </button>
                    </div>
                    ${dueDate ? `<div class="task-due-date ${dueDateClass}">
                        <i class="fas fa-calendar"></i>
                        ${dueDateText}
                    </div>` : ''}
                </div>
            </div>
        `;
    }
    
    bindTaskEvents() {
        // Task cards click-to-edit (excluding buttons)
        document.querySelectorAll('.task-card').forEach(card => {
            card.addEventListener('click', (e) => {
                // Don't trigger if clicking on buttons
                if (e.target.closest('.task-action-btn') || e.target.closest('.badge-status')) {
                    return;
                }
                
                const taskId = card.getAttribute('data-id');
                this.openTaskModal(taskId);
            });
        });
    }
    
    filterTasks() {
        if (this.currentFilter === 'all') {
            return this.tasks;
        }
        
        // Status filters
        if (['todo', 'in-progress', 'done'].includes(this.currentFilter)) {
            return this.tasks.filter(task => task.status === this.currentFilter);
        }
        
        // Category filters
        return this.tasks.filter(task => task.category === this.currentFilter);
    }
    
    searchTasks(tasks) {
        if (!this.searchTerm) {
            return tasks;
        }
        
        return tasks.filter(task => 
            task.title.toLowerCase().includes(this.searchTerm) ||
            (task.description && task.description.toLowerCase().includes(this.searchTerm)) ||
            task.category.toLowerCase().includes(this.searchTerm) ||
            task.priority.toLowerCase().includes(this.searchTerm)
        );
    }
    
    sortTasks(tasks) {
        const sortedTasks = [...tasks];
        
        switch (this.sortBy) {
            case 'date-desc':
                return sortedTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            case 'date-asc':
                return sortedTasks.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            case 'priority-desc':
                const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 };
                return sortedTasks.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
            case 'priority-asc':
                const priorityOrderAsc = { 'high': 3, 'medium': 2, 'low': 1 };
                return sortedTasks.sort((a, b) => priorityOrderAsc[a.priority] - priorityOrderAsc[b.priority]);
            case 'due-date':
                return sortedTasks.sort((a, b) => {
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                });
            case 'alphabetical':
                return sortedTasks.sort((a, b) => a.title.localeCompare(b.title));
            default:
                return sortedTasks;
        }
    }
    
    updateCounts() {
        const counts = {
            all: this.tasks.length,
            todo: this.tasks.filter(t => t.status === 'todo').length,
            progress: this.tasks.filter(t => t.status === 'in-progress').length,
            done: this.tasks.filter(t => t.status === 'done').length,
            work: this.tasks.filter(t => t.category === 'work').length,
            personal: this.tasks.filter(t => t.category === 'personal').length,
            shopping: this.tasks.filter(t => t.category === 'shopping').length,
            health: this.tasks.filter(t => t.category === 'health').length
        };
        
        Object.keys(counts).forEach(key => {
            const element = document.getElementById(`count-${key}`);
            if (element) {
                element.textContent = counts[key];
            }
        });
    }
    
    loadTasks() {
        try {
            const tasks = localStorage.getItem('taskManager_tasks');
            return tasks ? JSON.parse(tasks) : this.getDefaultTasks();
        } catch (error) {
            console.error('Error loading tasks:', error);
            return this.getDefaultTasks();
        }
    }
    
    saveTasks() {
        try {
            localStorage.setItem('taskManager_tasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Error saving tasks:', error);
            alert('Error saving tasks. Please check your browser storage settings.');
        }
    }
    
    getDefaultTasks() {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        
        return [
            {
                id: this.generateId(),
                title: 'Welcome to Task Manager!',
                description: 'This is your first task. Click on it to edit or use the buttons to manage it.',
                category: 'personal',
                priority: 'medium',
                status: 'todo',
                dueDate: tomorrow.toISOString().split('T')[0],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: this.generateId(),
                title: 'Explore the features',
                description: 'Try adding, editing, and organizing your tasks. Use the sidebar to filter by status and category.',
                category: 'personal',
                priority: 'low',
                status: 'in-progress',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];
    }
    
    generateId() {
        return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    formatDate(date) {
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }
    
    formatStatus(status) {
        const statusMap = {
            'todo': 'To-Do',
            'in-progress': 'In Progress',
            'done': 'Done'
        };
        return statusMap[status] || status;
    }
    
    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    showNotification(message) {
        // Simple notification - could be enhanced with a proper toast system
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #10b981;
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            font-weight: 600;
            z-index: 10000;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
            transform: translateX(100%);
            transition: transform 0.3s ease;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
    
    // Export/Import functionality (bonus feature)
    exportTasks() {
        const dataStr = JSON.stringify(this.tasks, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `tasks_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
        this.showNotification('Tasks exported successfully!');
    }
    
    importTasks(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedTasks = JSON.parse(e.target.result);
                if (Array.isArray(importedTasks)) {
                    this.tasks = importedTasks;
                    this.saveTasks();
                    this.renderTasks();
                    this.updateCounts();
                    this.showNotification('Tasks imported successfully!');
                } else {
                    throw new Error('Invalid file format');
                }
            } catch (error) {
                alert('Error importing tasks. Please check the file format.');
            }
        };
        reader.readAsText(file);
    }
}

// Initialize the Task Manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
});

// Expose functions for inline event handlers
window.openTaskModal = () => taskManager.openTaskModal();
window.closeTaskModal = () => taskManager.closeTaskModal();