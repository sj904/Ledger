// 记账本应用主脚本

// 数据存储模块
const Storage = {
    RECORDS_KEY: 'ledger_records',
    CATEGORIES_KEY: 'ledger_categories',
    
    // 默认分类
    defaultCategories: {
        expense: [
            { id: 'exp_1', name: '餐饮', icon: '🍽️' },
            { id: 'exp_2', name: '交通', icon: '🚗' },
            { id: 'exp_3', name: '购物', icon: '🛒' },
            { id: 'exp_4', name: '娱乐', icon: '🎮' },
            { id: 'exp_5', name: '医疗', icon: '💊' },
            { id: 'exp_6', name: '教育', icon: '📚' },
            { id: 'exp_7', name: '住房', icon: '🏠' },
            { id: 'exp_8', name: '其他', icon: '📝' }
        ],
        income: [
            { id: 'inc_1', name: '工资', icon: '💼' },
            { id: 'inc_2', name: '奖金', icon: '🎁' },
            { id: 'inc_3', name: '投资', icon: '📈' },
            { id: 'inc_4', name: '兼职', icon: '💻' },
            { id: 'inc_5', name: '其他', icon: '📝' }
        ]
    },
    
    // 初始化
    init() {
        if (!localStorage.getItem(this.CATEGORIES_KEY)) {
            localStorage.setItem(this.CATEGORIES_KEY, JSON.stringify(this.defaultCategories));
        }
        if (!localStorage.getItem(this.RECORDS_KEY)) {
            localStorage.setItem(this.RECORDS_KEY, JSON.stringify([]));
        }
    },
    
    // 获取所有记录
    getRecords() {
        const records = localStorage.getItem(this.RECORDS_KEY);
        return records ? JSON.parse(records) : [];
    },
    
    // 保存记录
    saveRecords(records) {
        localStorage.setItem(this.RECORDS_KEY, JSON.stringify(records));
    },
    
    // 添加记录
    addRecord(record) {
        const records = this.getRecords();
        record.id = Date.now().toString();
        record.createdAt = new Date().toISOString();
        records.push(record);
        this.saveRecords(records);
        return record;
    },
    
    // 更新记录
    updateRecord(id, updatedRecord) {
        const records = this.getRecords();
        const index = records.findIndex(r => r.id === id);
        if (index !== -1) {
            records[index] = { ...records[index], ...updatedRecord, updatedAt: new Date().toISOString() };
            this.saveRecords(records);
            return records[index];
        }
        return null;
    },
    
    // 删除记录
    deleteRecord(id) {
        const records = this.getRecords();
        const filteredRecords = records.filter(r => r.id !== id);
        this.saveRecords(filteredRecords);
        return filteredRecords.length !== records.length;
    },
    
    // 获取分类
    getCategories() {
        const categories = localStorage.getItem(this.CATEGORIES_KEY);
        return categories ? JSON.parse(categories) : this.defaultCategories;
    },
    
    // 获取分类名称
    getCategoryName(type, categoryId) {
        const categories = this.getCategories();
        const categoryList = categories[type] || [];
        const category = categoryList.find(c => c.id === categoryId);
        return category ? category.name : '未知';
    },
    
    // 获取分类图标
    getCategoryIcon(type, categoryId) {
        const categories = this.getCategories();
        const categoryList = categories[type] || [];
        const category = categoryList.find(c => c.id === categoryId);
        return category ? category.icon : '📝';
    }
};

// 记录管理模块
const RecordManager = {
    currentFilters: {
        type: 'all',
        category: 'all',
        startDate: '',
        endDate: ''
    },
    
    // 初始化
    init() {
        this.loadCategories();
        this.setDefaultDate();
        this.loadRecords();
        this.bindEvents();
    },
    
    // 加载分类到下拉框
    loadCategories() {
        const categories = Storage.getCategories();
        
        // 加载添加记录表单的分类
        this.updateCategorySelect('category', 'expense', categories);
        this.updateCategorySelect('edit-category', 'expense', categories);
        
        // 加载筛选的分类
        this.updateFilterCategorySelect(categories);
    },
    
    // 更新分类下拉框
    updateCategorySelect(selectId, type, categories) {
        const select = document.getElementById(selectId);
        if (!select) return;
        
        select.innerHTML = '';
        const categoryList = categories[type] || [];
        
        categoryList.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = `${category.icon} ${category.name}`;
            select.appendChild(option);
        });
    },
    
    // 更新筛选分类下拉框
    updateFilterCategorySelect(categories) {
        const select = document.getElementById('filter-category');
        if (!select) return;
        
        select.innerHTML = '<option value="all">全部</option>';
        
        // 添加支出分类
        const expenseGroup = document.createElement('optgroup');
        expenseGroup.label = '支出';
        (categories.expense || []).forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = `${category.icon} ${category.name} (支出)`;
            expenseGroup.appendChild(option);
        });
        select.appendChild(expenseGroup);
        
        // 添加收入分类
        const incomeGroup = document.createElement('optgroup');
        incomeGroup.label = '收入';
        (categories.income || []).forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = `${category.icon} ${category.name} (收入)`;
            incomeGroup.appendChild(option);
        });
        select.appendChild(incomeGroup);
    },
    
    // 设置默认日期为今天
    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        const dateInputs = ['date', 'edit-date'];
        dateInputs.forEach(id => {
            const input = document.getElementById(id);
            if (input) input.value = today;
        });
    },
    
    // 加载记录列表
    loadRecords() {
        let records = Storage.getRecords();
        
        // 应用筛选
        records = this.applyFilters(records);
        
        // 按日期降序排序
        records.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        this.renderRecords(records);
        this.updateSummary(records);
    },
    
    // 应用筛选
    applyFilters(records) {
        const { type, category, startDate, endDate } = this.currentFilters;
        
        return records.filter(record => {
            // 类型筛选
            if (type !== 'all' && record.type !== type) {
                return false;
            }
            
            // 分类筛选
            if (category !== 'all' && record.category !== category) {
                return false;
            }
            
            // 日期范围筛选
            if (startDate && record.date < startDate) {
                return false;
            }
            if (endDate && record.date > endDate) {
                return false;
            }
            
            return true;
        });
    },
    
    // 渲染记录列表
    renderRecords(records) {
        const listContainer = document.getElementById('records-list');
        if (!listContainer) return;
        
        if (records.length === 0) {
            listContainer.innerHTML = '<p class="no-records">暂无记录</p>';
            return;
        }
        
        listContainer.innerHTML = records.map(record => {
            const categoryName = Storage.getCategoryName(record.type, record.category);
            const categoryIcon = Storage.getCategoryIcon(record.type, record.category);
            const amountClass = record.type === 'expense' ? 'expense' : 'income';
            const amountPrefix = record.type === 'expense' ? '-' : '+';
            const description = record.description || '无备注';
            
            return `
                <div class="record-item ${record.type}" data-id="${record.id}">
                    <div class="record-icon">${categoryIcon}</div>
                    <div class="record-info">
                        <div class="record-category">${categoryName}</div>
                        <div class="record-description">${description}</div>
                        <div class="record-date">${record.date}</div>
                    </div>
                    <div class="record-amount ${amountClass}">
                        ${amountPrefix}¥${parseFloat(record.amount).toFixed(2)}
                    </div>
                    <div class="record-actions">
                        <button class="action-btn edit-btn" data-id="${record.id}">编辑</button>
                        <button class="action-btn delete-btn" data-id="${record.id}">删除</button>
                    </div>
                </div>
            `;
        }).join('');
    },
    
    // 更新汇总信息
    updateSummary(records) {
        let totalIncome = 0;
        let totalExpense = 0;
        
        records.forEach(record => {
            if (record.type === 'income') {
                totalIncome += parseFloat(record.amount);
            } else {
                totalExpense += parseFloat(record.amount);
            }
        });
        
        const netBalance = totalIncome - totalExpense;
        
        // 更新记录页面的汇总
        const totalIncomeEl = document.getElementById('total-income');
        const totalExpenseEl = document.getElementById('total-expense');
        const netBalanceEl = document.getElementById('net-balance');
        
        if (totalIncomeEl) totalIncomeEl.textContent = totalIncome.toFixed(2);
        if (totalExpenseEl) totalExpenseEl.textContent = totalExpense.toFixed(2);
        if (netBalanceEl) netBalanceEl.textContent = netBalance.toFixed(2);
        
        // 更新统计页面的概览
        const statTotalIncomeEl = document.getElementById('stat-total-income');
        const statTotalExpenseEl = document.getElementById('stat-total-expense');
        const statNetBalanceEl = document.getElementById('stat-net-balance');
        const statRecordCountEl = document.getElementById('stat-record-count');
        
        if (statTotalIncomeEl) statTotalIncomeEl.textContent = `¥${totalIncome.toFixed(2)}`;
        if (statTotalExpenseEl) statTotalExpenseEl.textContent = `¥${totalExpense.toFixed(2)}`;
        if (statNetBalanceEl) statNetBalanceEl.textContent = `¥${netBalance.toFixed(2)}`;
        if (statRecordCountEl) statRecordCountEl.textContent = records.length;
    },
    
    // 绑定事件
    bindEvents() {
        // 表单提交
        const recordForm = document.getElementById('record-form');
        if (recordForm) {
            recordForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleAddRecord();
            });
        }
        
        // 类型改变时更新分类
        const typeSelect = document.getElementById('type');
        if (typeSelect) {
            typeSelect.addEventListener('change', (e) => {
                const categories = Storage.getCategories();
                this.updateCategorySelect('category', e.target.value, categories);
            });
        }
        
        const editTypeSelect = document.getElementById('edit-type');
        if (editTypeSelect) {
            editTypeSelect.addEventListener('change', (e) => {
                const categories = Storage.getCategories();
                this.updateCategorySelect('edit-category', e.target.value, categories);
            });
        }
        
        // 重置表单
        const resetBtn = document.getElementById('reset-form');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                const recordForm = document.getElementById('record-form');
                if (recordForm) recordForm.reset();
                this.setDefaultDate();
            });
        }
        
        // 筛选事件
        this.bindFilterEvents();
        
        // 记录操作事件（编辑、删除）
        const recordsList = document.getElementById('records-list');
        if (recordsList) {
            recordsList.addEventListener('click', (e) => {
                const target = e.target;
                if (target.classList.contains('edit-btn')) {
                    const recordId = target.dataset.id;
                    this.handleEditRecord(recordId);
                } else if (target.classList.contains('delete-btn')) {
                    const recordId = target.dataset.id;
                    this.handleDeleteRecord(recordId);
                }
            });
        }
        
        // 编辑表单提交
        const editForm = document.getElementById('edit-form');
        if (editForm) {
            editForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleUpdateRecord();
            });
        }
        
        // 模态框关闭
        const closeBtn = document.querySelector('.close-btn');
        const cancelEditBtn = document.getElementById('cancel-edit');
        const modal = document.getElementById('edit-modal');
        
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                if (modal) modal.classList.remove('active');
            });
        }
        
        if (cancelEditBtn) {
            cancelEditBtn.addEventListener('click', () => {
                if (modal) modal.classList.remove('active');
            });
        }
        
        // 点击模态框外部关闭
        if (modal) {
            window.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        }
    },
    
    // 绑定筛选事件
    bindFilterEvents() {
        const applyFilterBtn = document.getElementById('apply-filter');
        const resetFilterBtn = document.getElementById('reset-filter');
        const filterTypeSelect = document.getElementById('filter-type');
        
        if (applyFilterBtn) {
            applyFilterBtn.addEventListener('click', () => {
                this.applyFilterChanges();
            });
        }
        
        if (resetFilterBtn) {
            resetFilterBtn.addEventListener('click', () => {
                this.resetFilters();
            });
        }
        
        // 筛选类型改变时更新分类选项
        if (filterTypeSelect) {
            filterTypeSelect.addEventListener('change', (e) => {
                const categories = Storage.getCategories();
                this.updateFilterCategorySelectByType(e.target.value, categories);
            });
        }
    },
    
    // 根据类型更新筛选分类下拉框
    updateFilterCategorySelectByType(type, categories) {
        const select = document.getElementById('filter-category');
        if (!select) return;
        
        select.innerHTML = '<option value="all">全部</option>';
        
        if (type === 'all') {
            // 显示所有分类
            const expenseGroup = document.createElement('optgroup');
            expenseGroup.label = '支出';
            (categories.expense || []).forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = `${category.icon} ${category.name} (支出)`;
                expenseGroup.appendChild(option);
            });
            select.appendChild(expenseGroup);
            
            const incomeGroup = document.createElement('optgroup');
            incomeGroup.label = '收入';
            (categories.income || []).forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = `${category.icon} ${category.name} (收入)`;
                incomeGroup.appendChild(option);
            });
            select.appendChild(incomeGroup);
        } else {
            // 只显示对应类型的分类
            const categoryList = categories[type] || [];
            categoryList.forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = `${category.icon} ${category.name}`;
                select.appendChild(option);
            });
        }
    },
    
    // 应用筛选变更
    applyFilterChanges() {
        const filterType = document.getElementById('filter-type');
        const filterCategory = document.getElementById('filter-category');
        const filterStartDate = document.getElementById('filter-start-date');
        const filterEndDate = document.getElementById('filter-end-date');
        
        this.currentFilters = {
            type: filterType ? filterType.value : 'all',
            category: filterCategory ? filterCategory.value : 'all',
            startDate: filterStartDate ? filterStartDate.value : '',
            endDate: filterEndDate ? filterEndDate.value : ''
        };
        
        this.loadRecords();
    },
    
    // 重置筛选
    resetFilters() {
        const filterType = document.getElementById('filter-type');
        const filterCategory = document.getElementById('filter-category');
        const filterStartDate = document.getElementById('filter-start-date');
        const filterEndDate = document.getElementById('filter-end-date');
        
        if (filterType) filterType.value = 'all';
        if (filterCategory) filterCategory.value = 'all';
        if (filterStartDate) filterStartDate.value = '';
        if (filterEndDate) filterEndDate.value = '';
        
        this.currentFilters = {
            type: 'all',
            category: 'all',
            startDate: '',
            endDate: ''
        };
        
        this.loadRecords();
    },
    
    // 处理添加记录
    handleAddRecord() {
        const type = document.getElementById('type').value;
        const category = document.getElementById('category').value;
        const amount = document.getElementById('amount').value;
        const date = document.getElementById('date').value;
        const description = document.getElementById('description').value;
        
        if (!amount || parseFloat(amount) <= 0) {
            alert('请输入有效的金额');
            return;
        }
        
        const record = {
            type,
            category,
            amount: parseFloat(amount),
            date,
            description
        };
        
        Storage.addRecord(record);
        
        // 重置表单
        const recordForm = document.getElementById('record-form');
        if (recordForm) recordForm.reset();
        this.setDefaultDate();
        
        // 重新加载记录
        this.loadRecords();
        
        // 更新统计
        StatisticsManager.updateStatistics();
    },
    
    // 处理编辑记录
    handleEditRecord(recordId) {
        const records = Storage.getRecords();
        const record = records.find(r => r.id === recordId);
        
        if (!record) return;
        
        // 填充表单
        document.getElementById('edit-id').value = record.id;
        document.getElementById('edit-type').value = record.type;
        document.getElementById('edit-amount').value = record.amount;
        document.getElementById('edit-date').value = record.date;
        document.getElementById('edit-description').value = record.description || '';
        
        // 更新分类下拉框
        const categories = Storage.getCategories();
        this.updateCategorySelect('edit-category', record.type, categories);
        document.getElementById('edit-category').value = record.category;
        
        // 显示模态框
        const modal = document.getElementById('edit-modal');
        if (modal) modal.classList.add('active');
    },
    
    // 处理更新记录
    handleUpdateRecord() {
        const id = document.getElementById('edit-id').value;
        const type = document.getElementById('edit-type').value;
        const category = document.getElementById('edit-category').value;
        const amount = document.getElementById('edit-amount').value;
        const date = document.getElementById('edit-date').value;
        const description = document.getElementById('edit-description').value;
        
        if (!amount || parseFloat(amount) <= 0) {
            alert('请输入有效的金额');
            return;
        }
        
        const updatedRecord = {
            type,
            category,
            amount: parseFloat(amount),
            date,
            description
        };
        
        Storage.updateRecord(id, updatedRecord);
        
        // 关闭模态框
        const modal = document.getElementById('edit-modal');
        if (modal) modal.classList.remove('active');
        
        // 重新加载记录
        this.loadRecords();
        
        // 更新统计
        StatisticsManager.updateStatistics();
    },
    
    // 处理删除记录
    handleDeleteRecord(recordId) {
        if (confirm('确定要删除这条记录吗？')) {
            Storage.deleteRecord(recordId);
            this.loadRecords();
            StatisticsManager.updateStatistics();
        }
    }
};

// 统计分析模块
const StatisticsManager = {
    currentTimeRange: 'month',
    customStartDate: '',
    customEndDate: '',
    trendDimension: 'day',
    trendType: 'all',
    trendCategory: 'all',
    trendChart: null,
    expenseCategoryChart: null,
    incomeCategoryChart: null,
    
    // 初始化
    init() {
        this.loadTrendCategories();
        this.bindEvents();
        this.updateStatistics();
    },
    
    // 加载趋势图分类选项
    loadTrendCategories() {
        const categorySelect = document.getElementById('trend-category');
        if (!categorySelect) return;
        
        const categories = Storage.getCategories();
        categorySelect.innerHTML = '<option value="all">全部</option>';
        
        // 添加支出分类
        const expenseGroup = document.createElement('optgroup');
        expenseGroup.label = '支出';
        (categories.expense || []).forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = `${category.icon} ${category.name} (支出)`;
            expenseGroup.appendChild(option);
        });
        categorySelect.appendChild(expenseGroup);
        
        // 添加收入分类
        const incomeGroup = document.createElement('optgroup');
        incomeGroup.label = '收入';
        (categories.income || []).forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = `${category.icon} ${category.name} (收入)`;
            incomeGroup.appendChild(option);
        });
        categorySelect.appendChild(incomeGroup);
    },
    
    // 绑定事件
    bindEvents() {
        // 时间范围选择
        const timeButtons = document.querySelectorAll('.time-btn');
        timeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.handleTimeRangeChange(e.target.dataset.range);
            });
        });
        
        // 自定义日期范围应用
        const applyStatRangeBtn = document.getElementById('apply-stat-range');
        if (applyStatRangeBtn) {
            applyStatRangeBtn.addEventListener('click', () => {
                this.applyCustomDateRange();
            });
        }
        
        // 趋势图筛选应用（类型和分类）
        const applyTrendFilterBtn = document.getElementById('apply-trend-filter');
        if (applyTrendFilterBtn) {
            applyTrendFilterBtn.addEventListener('click', () => {
                this.applyTrendFilters();
            });
        }
        
        // 统计维度切换时自动刷新（不需要点击应用筛选）
        const trendDimensionSelect = document.getElementById('trend-dimension');
        if (trendDimensionSelect) {
            trendDimensionSelect.addEventListener('change', () => {
                this.applyDimensionChange();
            });
        }
        
        // 趋势图类型改变时更新分类选项
        const trendTypeSelect = document.getElementById('trend-type');
        if (trendTypeSelect) {
            trendTypeSelect.addEventListener('change', () => {
                this.updateTrendCategoryOptions();
            });
        }
    },
    
    // 统计维度改变时自动刷新
    applyDimensionChange() {
        const dimensionSelect = document.getElementById('trend-dimension');
        if (dimensionSelect) {
            this.trendDimension = dimensionSelect.value;
        }
        
        // 重新获取记录并更新趋势图
        const records = this.getRecordsInRange();
        this.updateTrendChart(records);
    },
    
    // 更新趋势图分类选项（根据类型筛选）
    updateTrendCategoryOptions() {
        const typeSelect = document.getElementById('trend-type');
        const categorySelect = document.getElementById('trend-category');
        if (!typeSelect || !categorySelect) return;
        
        const selectedType = typeSelect.value;
        const categories = Storage.getCategories();
        
        categorySelect.innerHTML = '<option value="all">全部</option>';
        
        if (selectedType === 'all') {
            // 显示所有分类
            const expenseGroup = document.createElement('optgroup');
            expenseGroup.label = '支出';
            (categories.expense || []).forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = `${category.icon} ${category.name} (支出)`;
                expenseGroup.appendChild(option);
            });
            categorySelect.appendChild(expenseGroup);
            
            const incomeGroup = document.createElement('optgroup');
            incomeGroup.label = '收入';
            (categories.income || []).forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = `${category.icon} ${category.name} (收入)`;
                incomeGroup.appendChild(option);
            });
            categorySelect.appendChild(incomeGroup);
        } else {
            // 只显示对应类型的分类
            const categoryList = categories[selectedType] || [];
            categoryList.forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = `${category.icon} ${category.name}`;
                categorySelect.appendChild(option);
            });
        }
    },
    
    // 应用趋势图筛选
    applyTrendFilters() {
        const dimensionSelect = document.getElementById('trend-dimension');
        const typeSelect = document.getElementById('trend-type');
        const categorySelect = document.getElementById('trend-category');
        
        if (dimensionSelect) this.trendDimension = dimensionSelect.value;
        if (typeSelect) this.trendType = typeSelect.value;
        if (categorySelect) this.trendCategory = categorySelect.value;
        
        // 重新获取记录并更新趋势图
        const records = this.getRecordsInRange();
        this.updateTrendChart(records);
    },
    
    // 处理时间范围变更
    handleTimeRangeChange(range) {
        // 更新按钮状态
        const timeButtons = document.querySelectorAll('.time-btn');
        timeButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.range === range) {
                btn.classList.add('active');
            }
        });
        
        // 显示/隐藏自定义日期
        const customDateRange = document.getElementById('custom-date-range');
        if (customDateRange) {
            if (range === 'custom') {
                customDateRange.classList.add('active');
            } else {
                customDateRange.classList.remove('active');
            }
        }
        
        this.currentTimeRange = range;
        this.updateStatistics();
    },
    
    // 应用自定义日期范围
    applyCustomDateRange() {
        const startDate = document.getElementById('stat-start-date');
        const endDate = document.getElementById('stat-end-date');
        
        this.customStartDate = startDate ? startDate.value : '';
        this.customEndDate = endDate ? endDate.value : '';
        
        this.updateStatistics();
    },
    
    // 获取当前时间范围内的记录
    getRecordsInRange() {
        let records = Storage.getRecords();
        const today = new Date();
        let startDate, endDate;
        
        switch (this.currentTimeRange) {
            case 'month':
                // 本月
                startDate = new Date(today.getFullYear(), today.getMonth(), 1);
                endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
                break;
            case 'quarter':
                // 本季度
                const quarter = Math.floor(today.getMonth() / 3);
                startDate = new Date(today.getFullYear(), quarter * 3, 1);
                endDate = new Date(today.getFullYear(), quarter * 3 + 3, 0);
                break;
            case 'year':
                // 本年
                startDate = new Date(today.getFullYear(), 0, 1);
                endDate = new Date(today.getFullYear(), 11, 31);
                break;
            case 'custom':
                // 自定义
                if (this.customStartDate) {
                    startDate = new Date(this.customStartDate);
                }
                if (this.customEndDate) {
                    endDate = new Date(this.customEndDate);
                }
                break;
        }
        
        // 筛选日期
        if (startDate) {
            records = records.filter(r => new Date(r.date) >= startDate);
        }
        if (endDate) {
            records = records.filter(r => new Date(r.date) <= endDate);
        }
        
        return records;
    },
    
    // 更新所有统计数据
    updateStatistics() {
        const records = this.getRecordsInRange();
        
        // 更新概览
        this.updateOverview(records);
        
        // 更新图表
        this.updateTrendChart(records);
        this.updateCategoryCharts(records);
        
        // 更新分类明细
        this.updateCategoryDetails(records);
    },
    
    // 更新概览
    updateOverview(records) {
        let totalIncome = 0;
        let totalExpense = 0;
        
        records.forEach(record => {
            if (record.type === 'income') {
                totalIncome += parseFloat(record.amount);
            } else {
                totalExpense += parseFloat(record.amount);
            }
        });
        
        const netBalance = totalIncome - totalExpense;
        
        // 更新统计页面的概览
        const statTotalIncomeEl = document.getElementById('stat-total-income');
        const statTotalExpenseEl = document.getElementById('stat-total-expense');
        const statNetBalanceEl = document.getElementById('stat-net-balance');
        const statRecordCountEl = document.getElementById('stat-record-count');
        
        if (statTotalIncomeEl) statTotalIncomeEl.textContent = `¥${totalIncome.toFixed(2)}`;
        if (statTotalExpenseEl) statTotalExpenseEl.textContent = `¥${totalExpense.toFixed(2)}`;
        if (statNetBalanceEl) statNetBalanceEl.textContent = `¥${netBalance.toFixed(2)}`;
        if (statRecordCountEl) statRecordCountEl.textContent = records.length;
    },
    
    // 获取按维度聚合的日期标签
    getDimensionLabel(dateStr, dimension) {
        const date = new Date(dateStr);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const weekDay = date.getDay();
        
        // 计算周一的日期（周一为一周的开始）
        const monday = new Date(date);
        const dayOffset = weekDay === 0 ? -6 : 1 - weekDay;
        monday.setDate(date.getDate() + dayOffset);
        const mondayStr = `${monday.getMonth() + 1}/${monday.getDate()}`;
        
        // 计算周日的日期
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        const sundayStr = `${sunday.getMonth() + 1}/${sunday.getDate()}`;
        
        switch (dimension) {
            case 'day':
                return `${month}/${day}`;
            case 'week':
                return `${mondayStr}-${sundayStr}`;
            case 'month':
                return `${year}年${month}月`;
            case 'year':
                return `${year}年`;
            default:
                return `${month}/${day}`;
        }
    },
    
    // 更新趋势图
    updateTrendChart(records) {
        const ctx = document.getElementById('trend-chart');
        if (!ctx) return;
        
        // 应用类型和分类筛选
        let filteredRecords = records;
        
        // 类型筛选
        if (this.trendType !== 'all') {
            filteredRecords = filteredRecords.filter(r => r.type === this.trendType);
        }
        
        // 分类筛选
        if (this.trendCategory !== 'all') {
            filteredRecords = filteredRecords.filter(r => r.category === this.trendCategory);
        }
        
        // 按维度分组统计
        const aggregatedData = {};
        
        filteredRecords.forEach(record => {
            const label = this.getDimensionLabel(record.date, this.trendDimension);
            if (!aggregatedData[label]) {
                aggregatedData[label] = { income: 0, expense: 0, originalDates: [] };
            }
            // 保存原始日期用于排序
            if (!aggregatedData[label].originalDates.includes(record.date)) {
                aggregatedData[label].originalDates.push(record.date);
            }
            
            if (record.type === 'income') {
                aggregatedData[label].income += parseFloat(record.amount);
            } else {
                aggregatedData[label].expense += parseFloat(record.amount);
            }
        });
        
        // 按日期排序
        const sortedLabels = Object.keys(aggregatedData).sort((a, b) => {
            const dateA = new Date(aggregatedData[a].originalDates.sort()[0]);
            const dateB = new Date(aggregatedData[b].originalDates.sort()[0]);
            return dateA - dateB;
        });
        
        // 准备图表数据
        const labels = sortedLabels;
        const incomeData = sortedLabels.map(label => aggregatedData[label].income);
        const expenseData = sortedLabels.map(label => aggregatedData[label].expense);
        
        // 销毁旧图表
        if (this.trendChart) {
            this.trendChart.destroy();
        }
        
        // 准备数据集
        const datasets = [];
        
        // 根据筛选类型决定显示哪些数据集
        if (this.trendType === 'all' || this.trendType === 'income') {
            datasets.push({
                label: '收入',
                data: incomeData,
                borderColor: '#38a169',
                backgroundColor: 'rgba(56, 161, 105, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            });
        }
        
        if (this.trendType === 'all' || this.trendType === 'expense') {
            datasets.push({
                label: '支出',
                data: expenseData,
                borderColor: '#e53e3e',
                backgroundColor: 'rgba(229, 62, 62, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            });
        }
        
        // 创建新图表
        this.trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ¥${context.raw.toFixed(2)}`;
                            }
                        }
                    },
                    datalabels: {
                        display: true,
                        formatter: function(value) {
                            if (value === 0) return null;
                            return Math.round(value);
                        },
                        color: '#4a5568',
                        font: {
                            weight: 'bold',
                            size: 11
                        },
                        align: 'top',
                        offset: 4
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '¥' + value;
                            }
                        }
                    }
                }
            }
        });
    },
    
    // 更新分类图表
    updateCategoryCharts(records) {
        // 按分类统计支出
        const expenseByCategory = {};
        const incomeByCategory = {};
        
        records.forEach(record => {
            const categoryName = Storage.getCategoryName(record.type, record.category);
            
            if (record.type === 'expense') {
                if (!expenseByCategory[categoryName]) {
                    expenseByCategory[categoryName] = 0;
                }
                expenseByCategory[categoryName] += parseFloat(record.amount);
            } else {
                if (!incomeByCategory[categoryName]) {
                    incomeByCategory[categoryName] = 0;
                }
                incomeByCategory[categoryName] += parseFloat(record.amount);
            }
        });
        
        // 更新支出分类图表
        const expenseCtx = document.getElementById('expense-category-chart');
        if (expenseCtx) {
            if (this.expenseCategoryChart) {
                this.expenseCategoryChart.destroy();
            }
            
            const expenseLabels = Object.keys(expenseByCategory);
            const expenseData = Object.values(expenseByCategory);
            
            if (expenseLabels.length > 0) {
                this.expenseCategoryChart = new Chart(expenseCtx, {
                    type: 'doughnut',
                    data: {
                        labels: expenseLabels,
                        datasets: [{
                            data: expenseData,
                            backgroundColor: [
                                '#e53e3e', '#ed8936', '#d69e2e', '#38a169',
                                '#3182ce', '#805ad5', '#d53f8c', '#718096'
                            ],
                            borderWidth: 2,
                            borderColor: '#fff'
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: true,
                        aspectRatio: 1,
                        plugins: {
                            legend: {
                                position: 'right',
                            },
                            tooltip: {
                                callbacks: {
                                    label: function(context) {
                                        const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                        const percentage = ((context.raw / total) * 100).toFixed(1);
                                        return `${context.label}: ¥${context.raw.toFixed(2)} (${percentage}%)`;
                                    }
                                }
                            },
                            datalabels: {
                                display: true,
                                formatter: function(value, context) {
                                    const total = context.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                                    const percentage = Math.round((value / total) * 100);
                                    return `${Math.round(value)}\n(${percentage}%)`;
                                },
                                color: '#fff',
                                font: {
                                    weight: 'bold',
                                    size: 12
                                },
                                textAlign: 'center'
                            }
                        }
                    }
                });
            }
        }
        
        // 更新收入分类图表
        const incomeCtx = document.getElementById('income-category-chart');
        if (incomeCtx) {
            if (this.incomeCategoryChart) {
                this.incomeCategoryChart.destroy();
            }
            
            const incomeLabels = Object.keys(incomeByCategory);
            const incomeData = Object.values(incomeByCategory);
            
            if (incomeLabels.length > 0) {
                this.incomeCategoryChart = new Chart(incomeCtx, {
                    type: 'doughnut',
                    data: {
                        labels: incomeLabels,
                        datasets: [{
                            data: incomeData,
                            backgroundColor: [
                                '#38a169', '#3182ce', '#805ad5', '#d69e2e',
                                '#ed8936', '#e53e3e', '#d53f8c', '#718096'
                            ],
                            borderWidth: 2,
                            borderColor: '#fff'
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: true,
                        aspectRatio: 1,
                        plugins: {
                            legend: {
                                position: 'right',
                            },
                            tooltip: {
                                callbacks: {
                                    label: function(context) {
                                        const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                        const percentage = ((context.raw / total) * 100).toFixed(1);
                                        return `${context.label}: ¥${context.raw.toFixed(2)} (${percentage}%)`;
                                    }
                                }
                            },
                            datalabels: {
                                display: true,
                                formatter: function(value, context) {
                                    const total = context.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                                    const percentage = Math.round((value / total) * 100);
                                    return `${Math.round(value)}\n(${percentage}%)`;
                                },
                                color: '#fff',
                                font: {
                                    weight: 'bold',
                                    size: 12
                                },
                                textAlign: 'center'
                            }
                        }
                    }
                });
            }
        }
    },
    
    // 更新分类明细
    updateCategoryDetails(records) {
        // 按分类统计
        const expenseByCategory = {};
        const incomeByCategory = {};
        let totalExpense = 0;
        let totalIncome = 0;
        
        records.forEach(record => {
            const categoryId = record.category;
            const categoryName = Storage.getCategoryName(record.type, categoryId);
            const categoryIcon = Storage.getCategoryIcon(record.type, categoryId);
            const amount = parseFloat(record.amount);
            
            if (record.type === 'expense') {
                if (!expenseByCategory[categoryId]) {
                    expenseByCategory[categoryId] = { name: categoryName, icon: categoryIcon, amount: 0 };
                }
                expenseByCategory[categoryId].amount += amount;
                totalExpense += amount;
            } else {
                if (!incomeByCategory[categoryId]) {
                    incomeByCategory[categoryId] = { name: categoryName, icon: categoryIcon, amount: 0 };
                }
                incomeByCategory[categoryId].amount += amount;
                totalIncome += amount;
            }
        });
        
        // 渲染支出明细
        const expenseDetailsEl = document.getElementById('expense-details');
        if (expenseDetailsEl) {
            if (Object.keys(expenseByCategory).length === 0) {
                expenseDetailsEl.innerHTML = '<div class="detail-item"><span>暂无支出记录</span></div>';
            } else {
                // 按金额降序排序
                const sortedExpenses = Object.values(expenseByCategory).sort((a, b) => b.amount - a.amount);
                
                expenseDetailsEl.innerHTML = sortedExpenses.map(item => {
                    const percentage = totalExpense > 0 ? ((item.amount / totalExpense) * 100).toFixed(1) : 0;
                    return `
                        <div class="detail-item">
                            <div class="detail-category">
                                <span class="detail-icon">${item.icon}</span>
                                <span class="detail-name">${item.name}</span>
                            </div>
                            <div>
                                <span class="detail-amount" style="color: #e53e3e;">¥${item.amount.toFixed(2)}</span>
                                <span class="detail-percentage">(${percentage}%)</span>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }
        
        // 渲染收入明细
        const incomeDetailsEl = document.getElementById('income-details');
        if (incomeDetailsEl) {
            if (Object.keys(incomeByCategory).length === 0) {
                incomeDetailsEl.innerHTML = '<div class="detail-item"><span>暂无收入记录</span></div>';
            } else {
                // 按金额降序排序
                const sortedIncomes = Object.values(incomeByCategory).sort((a, b) => b.amount - a.amount);
                
                incomeDetailsEl.innerHTML = sortedIncomes.map(item => {
                    const percentage = totalIncome > 0 ? ((item.amount / totalIncome) * 100).toFixed(1) : 0;
                    return `
                        <div class="detail-item">
                            <div class="detail-category">
                                <span class="detail-icon">${item.icon}</span>
                                <span class="detail-name">${item.name}</span>
                            </div>
                            <div>
                                <span class="detail-amount" style="color: #38a169;">¥${item.amount.toFixed(2)}</span>
                                <span class="detail-percentage">(${percentage}%)</span>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }
    }
};

// 导航模块
const Navigation = {
    init() {
        this.bindEvents();
    },
    
    bindEvents() {
        const navButtons = document.querySelectorAll('.nav-btn');
        navButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.dataset.tab);
            });
        });
    },
    
    switchTab(tabName) {
        // 更新导航按钮状态
        const navButtons = document.querySelectorAll('.nav-btn');
        navButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.tab === tabName) {
                btn.classList.add('active');
            }
        });
        
        // 更新内容区域
        const tabContents = document.querySelectorAll('.tab-content');
        tabContents.forEach(content => {
            content.classList.remove('active');
        });
        
        const activeTab = document.getElementById(`${tabName}-tab`);
        if (activeTab) {
            activeTab.classList.add('active');
        }
        
        // 如果切换到统计页面，更新统计数据
        if (tabName === 'statistics') {
            StatisticsManager.updateStatistics();
        }
    }
};

// 注册Chart.js数据标签插件
Chart.register(ChartDataLabels);

// 应用初始化
document.addEventListener('DOMContentLoaded', () => {
    // 初始化存储
    Storage.init();
    
    // 初始化各个模块
    RecordManager.init();
    StatisticsManager.init();
    Navigation.init();
});
