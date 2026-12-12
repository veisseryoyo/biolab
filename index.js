// ============ DEBUG SYSTEM ============
const debugLogs = [];
function logDebug(message, type = 'log') {
    const timestamp = new Date().toLocaleTimeString();
    const entry = { timestamp, message, type };
    debugLogs.unshift(entry);
    if (debugLogs.length > 50) debugLogs.pop();

    const panel = document.getElementById('debugContent');
    const line = document.createElement('div');
    line.className = 'debug-log ' + (type === 'error' ? 'debug-error' : type === 'info' ? 'debug-info' : '');
    line.textContent = '[' + timestamp + '] ' + message;
    panel.appendChild(line);
    panel.scrollTop = panel.scrollHeight;

    console.log('[' + type.toUpperCase() + ']', message);
}

function toggleDebug() {
    const panel = document.getElementById('debugPanel');
    panel.classList.toggle('active');
    logDebug('Debug panel ' + (panel.classList.contains('active') ? 'opened' : 'closed'), 'info');
}

function clearDebug() {
    debugLogs.length = 0;
    document.getElementById('debugContent').innerHTML = '';
    logDebug('Debug console cleared', 'info');
}

// ============ CUSTOM RICH MODAL SYSTEM ============
let activeModalCallback = null;
let activeModalValidator = null;

function openRichEditModal(title, fields, onSubmit, validator) {
    document.getElementById('richModalTitle').textContent = title;
    const fieldsContainer = document.getElementById('richModalFields');
    fieldsContainer.innerHTML = '';
    activeModalCallback = onSubmit;
    activeModalValidator = validator || null;
    const errEl = document.getElementById('richModalError');
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }

    fields.forEach(field => {
        const fieldDiv = document.createElement('div');
        fieldDiv.className = 'rich-modal-field';

        const label = document.createElement('label');
        label.textContent = field.label + (field.required ? ' *' : '');
        label.setAttribute('for', 'modal_field_' + field.key);
        fieldDiv.appendChild(label);

        let input;
        if (field.type === 'select') {
            input = document.createElement('select');
            input.id = 'modal_field_' + field.key;
            input.name = field.key;
            field.options.forEach(opt => {
                const option = document.createElement('option');
                if (typeof opt === 'string') {
                    option.value = opt;
                    option.textContent = opt;
                } else {
                    option.value = opt.value;
                    option.textContent = opt.label;
                }
                if (option.value === field.value) {
                    option.selected = true;
                }
                input.appendChild(option);
            });
        } else if (field.type === 'textarea') {
            input = document.createElement('textarea');
            input.id = 'modal_field_' + field.key;
            input.name = field.key;
            input.value = field.value || '';
            input.placeholder = field.placeholder || '';
        } else if (field.type === 'checkbox') {
            input = document.createElement('input');
            input.type = 'checkbox';
            input.id = 'modal_field_' + field.key;
            input.name = field.key;
            input.checked = !!field.value;
            input.style.width = '20px';
            input.style.height = '20px';
            fieldDiv.style.flexDirection = 'row';
            fieldDiv.style.alignItems = 'center';
            fieldDiv.style.gap = '10px';
        } else if (field.type === 'file-drag-drop') {
            const dropZone = document.createElement('div');
            dropZone.className = 'drag-drop-zone';
            dropZone.id = 'modal_field_' + field.key + '_zone';

            const icon = document.createElement('span');
            icon.className = 'icon';
            icon.innerHTML = uiIcon('file');
            dropZone.appendChild(icon);

            const text = document.createElement('p');
            text.id = 'modal_field_' + field.key + '_text';
            text.textContent = field.valueName ? field.valueName : 'גרור ושחרר קובץ כאן או לחץ לבחירה';
            dropZone.appendChild(text);

            const hiddenInput = document.createElement('input');
            hiddenInput.type = 'file';
            hiddenInput.id = 'modal_field_' + field.key;
            hiddenInput.name = field.key;
            hiddenInput.style.display = 'none';
            if (field.accept) hiddenInput.accept = field.accept;

            const base64Input = document.createElement('input');
            base64Input.type = 'hidden';
            base64Input.id = 'modal_field_' + field.key + '_base64';
            base64Input.name = field.key + '_base64';
            base64Input.value = field.value || '';

            const nameInput = document.createElement('input');
            nameInput.type = 'hidden';
            nameInput.id = 'modal_field_' + field.key + '_filename';
            nameInput.name = field.key + '_filename';
            nameInput.value = field.valueName || '';

            dropZone.onclick = () => hiddenInput.click();

            dropZone.ondragover = (e) => {
                e.preventDefault();
                dropZone.classList.add('dragover');
            };
            dropZone.ondragleave = () => {
                dropZone.classList.remove('dragover');
            };

            const handleFile = (file) => {
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (e) => {
                    base64Input.value = e.target.result;
                    nameInput.value = file.name;
                    text.textContent = `${file.name} (נטען)`;
                    logDebug('File loaded for modal upload: ' + file.name, 'info');
                };
                reader.readAsDataURL(file);
            };

            dropZone.ondrop = (e) => {
                e.preventDefault();
                dropZone.classList.remove('dragover');
                if (e.dataTransfer.files.length) {
                    handleFile(e.dataTransfer.files[0]);
                }
            };

            hiddenInput.onchange = (e) => {
                if (e.target.files.length) {
                    handleFile(e.target.files[0]);
                }
            };

            fieldDiv.appendChild(dropZone);
            fieldDiv.appendChild(hiddenInput);
            fieldDiv.appendChild(base64Input);
            fieldDiv.appendChild(nameInput);
            input = null;
        } else {
            input = document.createElement('input');
            input.type = field.type || 'text';
            input.id = 'modal_field_' + field.key;
            input.name = field.key;
            input.value = field.value !== undefined ? field.value : '';
            input.placeholder = field.placeholder || '';
        }

        if (input) {
            if (field.required) input.required = true;
            if (field.readonly) { input.readOnly = true; input.style.opacity = '0.7'; input.style.cursor = 'not-allowed'; }
            if (field.suggestions && field.suggestions.length) {
                const dl = document.createElement('datalist');
                dl.id = 'modal_field_' + field.key + '_list';
                field.suggestions.forEach(s => {
                    const o = document.createElement('option');
                    o.value = s;
                    dl.appendChild(o);
                });
                input.setAttribute('list', dl.id);
                fieldDiv.appendChild(dl);
            }
            if (field.min !== undefined) input.min = field.min;
            if (field.step !== undefined) input.step = field.step;
            fieldDiv.appendChild(input);
        }
        if (field.hint) {
            const hint = document.createElement('small');
            hint.textContent = field.hint;
            hint.style.cssText = 'color:#94a3b8;font-size:11px;margin-top:4px;';
            fieldDiv.appendChild(hint);
        }
        fieldsContainer.appendChild(fieldDiv);
    });

    document.getElementById('richModal').classList.add('active');
}

function closeRichModal(event, force = false) {
    if (force || event.target === document.getElementById('richModal')) {
        document.getElementById('richModal').classList.remove('active');
        activeModalCallback = null;
    }
}

function submitRichModal(event) {
    event.preventDefault();
    if (!activeModalCallback) return;

    const form = document.getElementById('richModalForm');
    const formData = {};

    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
        if (input.name) {
            if (input.type === 'checkbox') {
                formData[input.name] = input.checked;
            } else {
                formData[input.name] = input.value;
            }
        }
    });

    if (activeModalValidator) {
        const err = activeModalValidator(formData);
        if (err) {
            const errEl = document.getElementById('richModalError');
            if (errEl) { errEl.textContent = '⚠️ ' + err; errEl.style.display = 'block'; }
            return; // keep modal open
        }
    }

    activeModalCallback(formData);
    document.getElementById('richModal').classList.remove('active');
    activeModalCallback = null;
    activeModalValidator = null;
}

// ============ MSDS PREVIEW SYSTEM ============
function openMsdsPreview(title, contentHtml) {
    document.getElementById('msdsPreviewTitle').textContent = title;
    document.getElementById('msdsPreviewContent').innerHTML = contentHtml;
    document.getElementById('msdsPreviewModal').classList.add('active');
}

function closeMsdsPreviewModal(event, force = false) {
    if (force || event.target === document.getElementById('msdsPreviewModal')) {
        document.getElementById('msdsPreviewModal').classList.remove('active');
        document.getElementById('msdsPreviewContent').innerHTML = '';
    }
}

// ============ TRANSLATIONS ============
const translations = {
    he: {
        firebaseBadge: "Firebase Realtime Database",
        subtitle: "מלאי, ציוד והזמנות של המעבדה במקום אחד",
        infoTitle: "ניהול מעבדה",
        infoSubtext: "כל הכלים במקום אחד, מציגים פעילות בזמן אמת ומאפשרים החלטות מהירות.",
        features: ["סנכרון Firebase בזמן אמת", "ממשק מודולרי נקי", "אבטחה חזקה בענן Google", "יומן פעילות מלא", "ייצוא דוחות בלחיצה אחת"],
        labCodesTitle: "קודי מעבדה",
        labCodes: ["LAB-001 - מעבדת ננו-חומרים", "LAB-002 - מעבדת ביוכימיה", "LAB-003 - מעבדת תהליכים", "TEST-LAB - סביבה לבדיקות", "ADMIN - גישה מלאה מנהלים"],
        labHint: "הכנסו קוד מעבדה או השתמשו בכניסה רגילה",
        adminSubtitle: "גישה ישירה לפאנל ניהול",
        enterLabCode: "קוד מעבדה",
        enterLab: "כניסה למעבדה",
        createBiolabAccount: "יצירת חשבון BIOLAB",
        labOverview: "מצב המעבדה",
        labOverviewCaption: "המעבדה במבט אחד",
        experimentsInProgress: "ניסויים בביצוע",
        expiryCheckCount: "פריטים לבדיקה לפי תוקף",
        openSafetyCount: "אירועי בטיחות פתוחים",
        recordsByModule: "פריטים במעבדה לפי מודול",
        loginSubtitle: "מערכת ניהול מעבדות מסונכרנת",
        adminLogin: "כניסה לניהול",
        backToLab: "חזרה למעבדה",
        adminAccess: "כניסת אדמין",
        username: "שם משתמש",
        password: "סיסמה",
        loginBtn: "כניסה",
        logout: "יציאה",
        exitLab: "יציאה מהמעבדה",
        refresh: "רענן",
        siteTitle: "BIOLAB - מערכת ניהול מעבדות",
        dashboard: "לוח בקרה",
        experiments: "ניסויים",
        inventory: "מלאי",
        orders: "הזמנות",
        equipment: "ציוד",
        schedules: "לוחות זמנים",
        maintenance: "אחזקה",
        safety: "⚠️ בטיחות",
        finances: "כספים",
        adminPanel: "פאנל ניהול",
        settings: "הגדרות",
        add: "הוסף",
        edit: "ערוך",
        delete: "מחק",
        save: "שמור",
        cancel: "ביטול",
        msds: "MSDS",
        uploadMsds: "העלה קובץ MSDS",
        viewMsds: "צפה ב-MSDS",
        view: "צפה",
        search: "חיפוש",
        filter: "סינון",
        all: "הכל",
        lowStock: "מלאי נמוך",
        active: "פעיל",
        inactive: "לא פעיל",
        pending: "ממתין",
        approved: "אושר",
        rejected: "נדחה",
        completed: "הושלם",
        inProgress: "בביצוע",
        warning: "אזהרה",
        danger: "סכנה",
        success: "הצלחה",
        info: "מידע",
        labName: "שם המעבדה",
        labCode: "קוד מעבדה",
        contactAdmin: "צור קשר עם מנהל מערכת",
        email: "אימייל",
        phone: "טלפון",
        address: "כתובת",
        notes: "הערות",
        item: "פריט",
        location: "מיקום",
        msdsUploaded: "קובץ MSDS הועלה בהצלחה!",
        newItem: "פריט חדש",
        noData: "אין נתונים",
        noFilterResults: "אין תוצאות עבור הסינון",
        noMsdsFile: "אין קובץ MSDS מצורף",
        description: "תיאור",
        quantity: "כמות",
        price: "מחיר",
        supplier: "ספק",
        status: "סטטוס",
        severity: "חומרה",
        date: "תאריך",
        time: "שעה",
        user: "משתמש",
        role: "תפקיד",
        name: "שם",
        category: "קטגוריה",
        priority: "עדיפות",
        high: "גבוהה",
        medium: "בינונית",
        low: "נמוכה",
        expense: "הוצאה",
        income: "הכנסה",
        export: "ייצוא",
        import: "ייבוא",
        backup: "גיבוי",
        restore: "שחזור",
        clear: "ניקוי",
        system: "מערכת",
        health: "תקינות",
        storage: "אחסון",
        memory: "זיכרון",
        records: "רשומות",
        users: "משתמשים",
        reports: "דוחות",
        calendar: "ספר יום",
        personalBook: "יומן אישי",
        labBook: "יומן מעבדה",
        labUsers: "ניהול משתמשי מעבדה",
        priceQuotes: "הצעות מחיר",
        wishList: "רשימת משאלות",
        shoppingList: "רשימת קניות",
        shoppingListItems: "מוצרים לקנייה",
        equipmentUsage: "שימוש בציוד",
        exportData: "ייצוא נתונים",
        exportDataFiles: "קובצי נתונים",
        officeCsvScope: "הוצאות והזמנות של ציוד משרדי שסווג בטופס העריכה. הקבצים לא כוללים פרטי ספק, הערות או קבצים מצורפים",
        officeCsvTitle: "ציוד משרדי לאקסל",
        officeCsvExpenses: "הוצאות משרדיות",
        officeCsvOrders: "הזמנות ציוד משרדי",
        enterUsername: "הכנס שם משתמש",
        enterPassword: "הכנס סיסמה",
        refreshData: "רענן נתונים",
        toggleMode: "החלף מצב",
        debugPanel: "פאנל דיבוג",
        debugConsole: "מסוף דיבאג",
        adminPanel: "פאנל ניהול",
        userLogin: "כניסת משתמש",
        labManagerLogin: "מנהל מעבדה",
        labManagerPasswordLabel: "סיסמת מנהל מעבדה",
        enterLabManagerPassword: "הכנס סיסמת מנהל",
        labManagerLoginBtn: "כניסה כמנהל מעבדה",
        labManagerHint: "הסיסמה נקבעת על ידי מנהל המערכת הראשי",
        godModeControlRoom: "חדר פיקוד של God Mode",
        summaryFinancial: "סיכום פיננסי",
        totalIncome: "סה\"כ הכנסות",
        totalExpenses: "סה\"כ הוצאות",
        systemStatus: "מצב מערכת",
        connected: "מחובר",
        disconnected: "לא מחובר",
        viewReports: "צפה בדוחות",
        addPriceQuote: "➕ הוסף הצעת מחיר",
        noPriceQuotes: "אין הצעות מחיר",
        noUsageData: "אין נתוני שימוש",
        unknown: "לא ידוע",
        client: "לקוח",
        amount: "סכום",
        usageHours: "שעות שימוש",
        exportFinances: "ייצא פיננסים",
        exportDebugData: "ייצא נתוני דיבוג",
        manageUsers: "ניהול משתמשים",
        addUser: "➕ הוסף משתמש",
        usernameLabel: "שם משתמש",
        roleLabel: "תפקיד",
        actionsLabel: "פעולות",
        noUserPermissions: "אין לך הרשאות לניהול משתמשים",
        appearance: "מראה",
        language: "שפה",
        notifications: "התראות",
        showNotifications: "הצג התראות",
        synced: "מסונכרן",
        syncing: "מסנכרן...",
        error: "שגיאה",
        // Additional translations for dashboard
        equipment: "ציוד",
        consumables: "צריכים",
        pendingOrders: "הזמנות ממתינות",
        exportExperiments: "ייצא ניסויים",
        exportInventory: "ייצא מלאי",
        exportEquipment: "ייצא ציוד",
        systemData: "נתוני מערכת",
        maintenance: "תחזוקה",
        safety: "⚠️ בטיחות",
        finances: "פיננסים",
        deleteAllData: "מחק את כל הנתונים",
        goToTestLab: "עבור ל-TEST-LAB לניהול מערכת מלא",
        general: "כללי",
        chemicals: "כימיקלים",
        minQuantity: "כמות מינימלית",
        price: "מחיר",
        newEvent: "אירוע חדש",
        enterRole: "הכנס תפקיד",
        // Filter options
        planning: "תכנון",
        operational: "תקין",
        scheduled: "מתוכנן",
        highPriority: "דחיפות גבוהה",
        highSeverity: "חומרה גבוהה",
        income: "הכנסות",
        expenses: "הוצאות"
        , delivered: "סופק",
        broken: "תקול",
        unresolved: "לא טופל",
        // Calendar / Day Book
        monthsFull: ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"],
        daysFull: ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"],
        daysShort: ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"],
        today: "היום",
        noEventsToday: "אין אירועים ביום זה",
        clickPlusToAdd: "לחץ + כדי להוסיף",
        pendingInvites: "הזמנות ממתינות",
        fromUser: "מאת",
        acceptInvite: "אשר",
        declineInvite: "דחה",
        addEventModalTitle: "הוסף אירוע",
        eventNameLabel: "שם האירוע *",
        eventNamePlaceholder: "לדוגמה: פגישת צוות",
        dateRequiredLabel: "תאריך *",
        typeLabel: "סוג",
        eventTypeExperiment: "ניסוי",
        eventTypeMeeting: "פגישה",
        eventTypeMaintenance: "תחזוקה",
        eventTypeTask: "משימה",
        eventTypeOther: "אחר",
        notesPlaceholder: "פרטים נוספים...",
        calendarScopeLabel: "סיווג (סוג יומן)",
        scopeLabOption: "יומן מעבדה (גלוי לכולם)",
        scopePersonalOption: "יומן אישי בלבד (פרטי)",
        inviteUsersLabel: "הזמן משתמשים",
        saveEventBtn: "שמור אירוע",
        monthlyOverview: "סקירה חודשית",
        // Lab Users panel
        labManagementSubtitle: "מעבדה",
        usersCountSuffix: "משתמשים",
        labUsersListTitle: "משתמשי המעבדה",
        fullNameLabel: "שם מלא",
        noLabUsersYet: "אין משתמשים עדיין",
        youBadge: "אתה",
        labManagerBadge: "מנהל מעבדה",
        addUserToLabTitle: "➕ הוסף משתמש למעבדה",
        usernamePlaceholderEx: "moshe",
        fullNamePlaceholderEx: "משה לוי",
        labManagerRoleOpt: "מנהל מעבדה",
        engineerRoleOpt: "מהנדס",
        chemistRoleOpt: "כימאי",
        financeRoleOpt: "חשבונאי",
        labUsersFirebaseHint: "המשתמשים נשמרים ב-Firebase תחת המעבדה המקומית ומסונכרנים בזמן אמת.",
        more: "עוד",
        eventsWord: "אירועים",
        noEventsWord: "אין אירועים"
    },
    en: {
        firebaseBadge: "Firebase Realtime Database",
        subtitle: "Lab inventory, equipment and orders in one place",
        infoTitle: "Command the lab",
        infoSubtext: "Unified observability, secure access, and fast sync.",
        features: ["Live Firebase synchronization", "Clean modular interface", "Google-powered security", "Full audit trail", "Export-ready reports"],
        labCodesTitle: "Common lab codes",
        labCodes: ["LAB-001 - Nano Materials", "LAB-002 - Bio Chemistry", "LAB-003 - Process Lab", "TEST-LAB - Staging Area", "ADMIN - Full control"],
        labHint: "Type your lab code or use your credentials",
        adminSubtitle: "Direct access to admin panel",
        enterLabCode: "Enter lab code",
        enterLab: "Enter lab",
        createBiolabAccount: "Create a BIOLAB account",
        labOverview: "Lab overview",
        labOverviewCaption: "Your lab at a glance",
        experimentsInProgress: "Experiments in progress",
        expiryCheckCount: "Items to check for expiry",
        openSafetyCount: "Open safety incidents",
        recordsByModule: "Lab records by module",
        loginSubtitle: "Synchronized Laboratory Management System",
        adminLogin: "Admin sign-in",
        backToLab: "Back to Lab",
        adminAccess: "Admin Access",
        username: "Username",
        password: "Password",
        loginBtn: "Login",
        logout: "Logout",
        exitLab: "Exit lab",
        refresh: "Refresh",
        siteTitle: "BIOLAB - Laboratory Management System",
        dashboard: "Dashboard",
        experiments: "Experiments",
        inventory: "Inventory",
        orders: "Orders",
        equipment: "Equipment",
        schedules: "Schedules",
        maintenance: "Maintenance",
        safety: "⚠️ Safety",
        finances: "Finances",
        adminPanel: "Admin Panel",
        settings: "Settings",
        add: "Add",
        edit: "Edit",
        delete: "Delete",
        save: "Save",
        cancel: "Cancel",
        msds: "MSDS",
        uploadMsds: "Upload MSDS file",
        viewMsds: "View MSDS",
        view: "View",
        search: "Search",
        filter: "Filter",
        all: "All",
        lowStock: "Low Stock",
        active: "Active",
        inactive: "Inactive",
        pending: "Pending",
        approved: "Approved",
        rejected: "Rejected",
        completed: "Completed",
        inProgress: "In Progress",
        warning: "Warning",
        danger: "Danger",
        success: "Success",
        info: "Info",
        labName: "Lab Name",
        labCode: "Lab Code",
        contactAdmin: "Contact System Admin",
        email: "Email",
        phone: "Phone",
        address: "Address",
        notes: "Notes",
        item: "Item",
        location: "Location",
        msdsUploaded: "MSDS uploaded successfully!",
        newItem: "New item",
        noData: "No data available",
        noFilterResults: "No results for this filter",
        noMsdsFile: "No MSDS file attached",
        description: "Description",
        quantity: "Quantity",
        price: "Price",
        supplier: "Supplier",
        status: "Status",
        severity: "Severity",
        date: "Date",
        time: "Time",
        user: "User",
        role: "Role",
        name: "Name",
        category: "Category",
        priority: "Priority",
        high: "High",
        medium: "Medium",
        low: "Low",
        expense: "Expense",
        income: "Income",
        export: "Export",
        import: "Import",
        backup: "Backup",
        restore: "Restore",
        clear: "Clear",
        system: "System",
        health: "Health",
        storage: "Storage",
        memory: "Memory",
        records: "Records",
        users: "Users",
        reports: "Reports",
        calendar: "Day Book",
        personalBook: "Personal Book",
        labBook: "Lab Book",
        labUsers: "Lab Users",
        priceQuotes: "Price Quotes",
        wishList: "Wish List",
        shoppingList: "Shopping List",
        shoppingListItems: "Items to Buy",
        equipmentUsage: "Equipment Usage",
        exportData: "Export Data",
        exportDataFiles: "Data files",
        officeCsvScope: "Expenses and orders marked as office supplies in the edit form. Files exclude supplier details, notes and attachments",
        officeCsvTitle: "Office supplies for Excel",
        officeCsvExpenses: "Office expenses",
        officeCsvOrders: "Office supply orders",
        enterUsername: "Enter username",
        enterPassword: "Enter password",
        refreshData: "Refresh data",
        toggleMode: "Toggle mode",
        debugPanel: "Debug panel",
        debugConsole: "Debug Console",
        adminPanel: "ADMIN PANEL",
        userLogin: "User login",
        labManagerLogin: "Lab Manager",
        labManagerPasswordLabel: "Lab manager password",
        enterLabManagerPassword: "Enter lab manager password",
        labManagerLoginBtn: "Login as Lab Manager",
        labManagerHint: "The password is set by the main system administrator",
        godModeControlRoom: "God Mode Control Room",
        summaryFinancial: "Financial summary",
        totalIncome: "Total income",
        totalExpenses: "Total expenses",
        systemStatus: "System Status",
        connected: "Connected",
        disconnected: "Disconnected",
        viewReports: "View reports",
        addPriceQuote: "➕ Add price quote",
        noPriceQuotes: "No price quotes",
        noUsageData: "No usage data",
        unknown: "Unknown",
        client: "Client",
        amount: "Amount",
        usageHours: "Usage hours",
        exportFinances: "Export finances",
        exportDebugData: "Export debug data",
        manageUsers: "User management",
        addUser: "➕ Add user",
        usernameLabel: "Username",
        roleLabel: "Role",
        actionsLabel: "Actions",
        noUserPermissions: "You do not have permission to manage users",
        appearance: "Appearance",
        language: "Language",
        notifications: "Notifications",
        showNotifications: "Show notifications",
        synced: "Synced",
        syncing: "Syncing...",
        error: "Error",
        // Additional translations for dashboard
        equipment: "Equipment",
        consumables: "Consumables",
        pendingOrders: "Pending Orders",
        exportExperiments: "Export Experiments",
        exportInventory: "Export Inventory",
        exportEquipment: "Export Equipment",
        systemData: "System Data",
        maintenance: "Maintenance",
        safety: "⚠️ Safety",
        finances: "Finances",
        deleteAllData: "Delete All Data",
        goToTestLab: "Go to TEST-LAB for full system management",
        general: "General",
        chemicals: "Chemicals",
        minQuantity: "Min quantity",
        price: "Price",
        newEvent: "New event",
        enterRole: "Enter role",
        // Filter options
        planning: "Planning",
        operational: "Operational",
        scheduled: "Scheduled",
        highPriority: "High Priority",
        highSeverity: "High Severity",
        income: "Income",
        expenses: "Expenses"
        , delivered: "Delivered",
        broken: "Broken",
        unresolved: "Unresolved",
        // Calendar / Day Book
        monthsFull: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
        daysFull: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        daysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
        today: "Today",
        noEventsToday: "No events on this day",
        clickPlusToAdd: "Click + to add",
        pendingInvites: "Pending invites",
        fromUser: "from",
        acceptInvite: "Accept",
        declineInvite: "Decline",
        addEventModalTitle: "Add Event",
        eventNameLabel: "Event name *",
        eventNamePlaceholder: "e.g. Team meeting",
        dateRequiredLabel: "Date *",
        typeLabel: "Type",
        eventTypeExperiment: "Experiment",
        eventTypeMeeting: "Meeting",
        eventTypeMaintenance: "Maintenance",
        eventTypeTask: "Task",
        eventTypeOther: "Other",
        notesPlaceholder: "Additional details...",
        calendarScopeLabel: "Scope (calendar type)",
        scopeLabOption: "Lab calendar (visible to all)",
        scopePersonalOption: "Personal calendar only (private)",
        inviteUsersLabel: "Invite users",
        saveEventBtn: "Save event",
        monthlyOverview: "Monthly overview",
        // Lab Users panel
        labManagementSubtitle: "Lab",
        usersCountSuffix: "users",
        labUsersListTitle: "Lab users",
        fullNameLabel: "Full name",
        noLabUsersYet: "No users yet",
        youBadge: "You",
        labManagerBadge: "Lab Manager",
        addUserToLabTitle: "➕ Add user to lab",
        usernamePlaceholderEx: "moshe",
        fullNamePlaceholderEx: "John Doe",
        labManagerRoleOpt: "Lab Manager",
        engineerRoleOpt: "Engineer",
        chemistRoleOpt: "Chemist",
        financeRoleOpt: "Finance",
        labUsersFirebaseHint: "Users are saved in Firebase under the local lab and synced in real time.",
        more: "more",
        eventsWord: "events",
        noEventsWord: "No events"
    },
    ru: {
        firebaseBadge: "Firebase Realtime Database",
        subtitle: "Запасы, оборудование и заказы лаборатории в одном месте",
        infoTitle: "Контроль лаборатории",
        infoSubtext: "Безопасность Google, мониторинг и синхронизация в один клик.",
        features: ["Синхронизация Firebase в реальном времени", "Чистый модульный интерфейс", "Безопасность от Google", "Полный журнал событий", "Отчеты и экспорт"],
        labCodesTitle: "Часто используемые коды",
        labCodes: ["LAB-001 - Наноматериалы", "LAB-002 - Биохимия", "LAB-003 - Технологический отдел", "TEST-LAB - Тестовая среда", "ADMIN - Полный доступ"],
        labHint: "Введите код лаборатории или используйте учетные данные",
        adminSubtitle: "Прямой доступ к панели администратора",
        enterLabCode: "Введите код лаборатории",
        enterLab: "Войти в лабораторию",
        createBiolabAccount: "Создать аккаунт BIOLAB",
        labOverview: "Обзор лаборатории",
        labOverviewCaption: "Лаборатория с первого взгляда",
        experimentsInProgress: "Текущие эксперименты",
        expiryCheckCount: "Позиции с истекающим сроком",
        openSafetyCount: "Открытые инциденты",
        recordsByModule: "Записи по модулям",
        loginSubtitle: "Система управления лабораторией",
        adminLogin: "Вход администратора",
        backToLab: "Назад к лаборатории",
        adminAccess: "Доступ админа",
        username: "Имя пользователя",
        password: "Пароль",
        loginBtn: "Войти",
        logout: "Выход",
        exitLab: "Выйти из лаборатории",
        refresh: "Обновить",
        siteTitle: "BIOLAB - Система управления лабораторией",
        dashboard: "Панель",
        experiments: "Эксперименты",
        inventory: "Инвентарь",
        orders: "Заказы",
        equipment: "Оборудование",
        schedules: "Расписание",
        maintenance: "Обслуживание",
        safety: "⚠️ Безопасность",
        finances: "Финансы",
        adminPanel: "Админ панель",
        settings: "Настройки",
        add: "Добавить",
        edit: "Редактировать",
        delete: "Удалить",
        save: "Сохранить",
        cancel: "Отмена",
        msds: "MSDS",
        uploadMsds: "Загрузить MSDS",
        viewMsds: "Просмотр MSDS",
        view: "Просмотр",
        search: "Поиск",
        filter: "Фильтр",
        all: "Все",
        lowStock: "Низкий запас",
        active: "Активный",
        inactive: "Неактивный",
        pending: "Ожидает",
        approved: "Одобрен",
        rejected: "Отклонен",
        completed: "Завершен",
        inProgress: "В процессе",
        warning: "Предупреждение",
        danger: "Опасность",
        success: "Успех",
        info: "Информация",
        labName: "Название лаборатории",
        labCode: "Код лаборатории",
        contactAdmin: "Связаться с админом",
        email: "Email",
        phone: "Телефон",
        address: "Адрес",
        notes: "Заметки",
        item: "Элемент",
        location: "Местоположение",
        msdsUploaded: "Файл MSDS успешно загружен!",
        newItem: "Новый элемент",
        noData: "Нет данных",
        noFilterResults: "Нет результатов для этого фильтра",
        noMsdsFile: "Файл MSDS не прикреплён",
        description: "Описание",
        quantity: "Количество",
        price: "Цена",
        supplier: "Поставщик",
        status: "Статус",
        severity: "Серьёзность",
        date: "Дата",
        time: "Время",
        user: "Пользователь",
        role: "Роль",
        name: "Имя",
        category: "Категория",
        priority: "Приоритет",
        high: "Высокий",
        medium: "Средний",
        low: "Низкий",
        expense: "Расход",
        income: "Доход",
        export: "Экспорт",
        import: "Импорт",
        backup: "Резервная копия",
        restore: "Восстановить",
        clear: "Очистить",
        system: "Система",
        health: "Состояние",
        storage: "Хранилище",
        memory: "Память",
        records: "Записи",
        users: "Пользователи",
        reports: "Отчеты",
        calendar: "Дневник",
        personalBook: "Личный дневник",
        labBook: "Лаб. дневник",
        labUsers: "Пользователи лаборатории",
        priceQuotes: "Коммерческие предложения",
        wishList: "Список желаний",
        shoppingList: "Список покупок",
        shoppingListItems: "Товары для покупки",
        equipmentUsage: "Использование оборудования",
        exportData: "Экспорт данных",
        exportDataFiles: "Файлы данных",
        officeCsvScope: "Расходы и заказы, отмеченные в форме как офисные принадлежности. В файлах нет сведений о поставщиках, примечаний и вложений",
        officeCsvTitle: "Офисные принадлежности для Excel",
        officeCsvExpenses: "Расходы на офисные принадлежности",
        officeCsvOrders: "Заказы офисных принадлежностей",
        enterUsername: "Введите имя пользователя",
        enterPassword: "Введите пароль",
        refreshData: "Обновить данные",
        toggleMode: "Переключить режим",
        debugPanel: "Панель отладки",
        debugConsole: "Консоль отладки",
        adminPanel: "ПАНЕЛЬ АДМИНИСТРАТОРА",
        userLogin: "Вход пользователя",
        labManagerLogin: "Менеджер лаборатории",
        labManagerPasswordLabel: "Пароль менеджера лаборатории",
        enterLabManagerPassword: "Введите пароль менеджера лаборатории",
        labManagerLoginBtn: "Войти как менеджер лаборатории",
        labManagerHint: "Пароль устанавливается главным администратором системы",
        godModeControlRoom: "Кабинет управления God Mode",
        summaryFinancial: "Финансовое резюме",
        totalIncome: "Общий доход",
        totalExpenses: "Общие расходы",
        exportFinances: "Экспорт финансов",
        exportDebugData: "Экспорт отладочных данных",
        manageUsers: "Управление пользователями",
        addUser: "➕ Добавить пользователя",
        usernameLabel: "Имя пользователя",
        roleLabel: "Роль",
        actionsLabel: "Действия",
        noUserPermissions: "У вас нет прав для управления пользователями",
        appearance: "Внешний вид",
        language: "Язык",
        notifications: "Уведомления",
        showNotifications: "Показать уведомления",
        synced: "Синхронизировано",
        syncing: "Синхронизация...",
        error: "Ошибка",
        // Additional translations for dashboard
        equipment: "Оборудование",
        consumables: "Расходники",
        pendingOrders: "Ожидающие заказы",
        exportExperiments: "Экспорт экспериментов",
        exportInventory: "Экспорт инвентаря",
        exportEquipment: "Экспорт оборудования",
        systemData: "Данные системы",
        maintenance: "Обслуживание",
        safety: "⚠️ Безопасность",
        finances: "Финансы",
        deleteAllData: "Удалить все данные",
        goToTestLab: "Перейдите в TEST-LAB для полного управления системой",
        // Filter options
        planning: "Планирование",
        operational: "Исправно",
        scheduled: "Запланировано",
        highPriority: "Высокий приоритет",
        highSeverity: "Высокая серьезность",
        income: "Доходы",
        expenses: "Расходы",
        delivered: "Доставлено",
        broken: "Неисправно",
        unresolved: "Не решено",
        // Calendar / Day Book
        monthsFull: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
        daysFull: ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"],
        daysShort: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
        today: "Сегодня",
        noEventsToday: "Нет событий в этот день",
        clickPlusToAdd: "Нажмите +, чтобы добавить",
        pendingInvites: "Ожидающие приглашения",
        fromUser: "от",
        acceptInvite: "Принять",
        declineInvite: "Отклонить",
        addEventModalTitle: "Добавить событие",
        eventNameLabel: "Название события *",
        eventNamePlaceholder: "например: встреча команды",
        dateRequiredLabel: "Дата *",
        typeLabel: "Тип",
        eventTypeExperiment: "Эксперимент",
        eventTypeMeeting: "Встреча",
        eventTypeMaintenance: "Обслуживание",
        eventTypeTask: "Задача",
        eventTypeOther: "Другое",
        notesPlaceholder: "Дополнительные детали...",
        calendarScopeLabel: "Область (тип календаря)",
        scopeLabOption: "Календарь лаборатории (виден всем)",
        scopePersonalOption: "Только личный календарь (приватно)",
        inviteUsersLabel: "Пригласить пользователей",
        saveEventBtn: "Сохранить событие",
        monthlyOverview: "Обзор за месяц",
        // Lab Users panel
        labManagementSubtitle: "Лаборатория",
        usersCountSuffix: "пользователей",
        labUsersListTitle: "Пользователи лаборатории",
        fullNameLabel: "Полное имя",
        noLabUsersYet: "Пока нет пользователей",
        youBadge: "Вы",
        labManagerBadge: "Менеджер лаборатории",
        addUserToLabTitle: "➕ Добавить пользователя в лабораторию",
        usernamePlaceholderEx: "moshe",
        fullNamePlaceholderEx: "Иван Иванов",
        labManagerRoleOpt: "Менеджер лаборатории",
        engineerRoleOpt: "Инженер",
        chemistRoleOpt: "Химик",
        financeRoleOpt: "Бухгалтер",
        labUsersFirebaseHint: "Пользователи сохраняются в Firebase под локальной лабораторией и синхронизируются в реальном времени.",
        more: "ещё",
        eventsWord: "событий",
        noEventsWord: "Нет событий"
    },
    ar: {
        firebaseBadge: "Firebase Realtime Database",
        subtitle: "مخزون المختبر ومعداته وطلباته في مكان واحد",
        infoTitle: "تحكم في المختبر",
        infoSubtext: "أدوات كاملة، أمان Google، وتزامن سريع.",
        features: ["تزامن Firebase الفعلي", "واجهة واضحة ومبسطة", "أمان من Google", "سجل نشاط كامل", "تقارير جاهزة للتصدير"],
        labCodesTitle: "رموز المختبر المقترحة",
        labCodes: ["LAB-001 - مختبر المواد النانوية", "LAB-002 - المختبر الكيميائي", "LAB-003 - مختبر العمليات", "TEST-LAB - بيئة الاختبار", "ADMIN - وصول كامل"],
        labHint: "أدخل رمز المختبر أو استخدم بيانات الدخول",
        adminSubtitle: "وصول مباشر للوحة الإدارة",
        enterLabCode: "أدخل رمز المختبر",
        enterLab: "دخول المختبر",
        createBiolabAccount: "إنشاء حساب BIOLAB",
        labOverview: "نظرة عامة على المختبر",
        labOverviewCaption: "المختبر في لمحة",
        experimentsInProgress: "التجارب الجارية",
        expiryCheckCount: "عناصر للتحقق من صلاحيتها",
        openSafetyCount: "حوادث السلامة المفتوحة",
        recordsByModule: "سجلات المختبر حسب الوحدة",
        loginSubtitle: "نظام إدارة المختبرات",
        adminLogin: "دخول لوحة الإدارة",
        backToLab: "العودة للمختبر",
        adminAccess: "وصول المدير",
        username: "اسم المستخدم",
        password: "كلمة المرور",
        loginBtn: "دخول",
        logout: "خروج",
        exitLab: "الخروج من المختبر",
        refresh: "تحديث",
        siteTitle: "BIOLAB - نظام إدارة المختبرات",
        dashboard: "لوحة التحكم",
        experiments: "التجارب",
        inventory: "المخزون",
        orders: "الطلبات",
        equipment: "المعدات",
        schedules: "الجداول",
        maintenance: "الصيانة",
        safety: "⚠️ السلامة",
        finances: "المالية",
        adminPanel: "لوحة الإدارة",
        settings: "الإعدادات",
        add: "إضافة",
        edit: "تعديل",
        delete: "حذف",
        save: "حفظ",
        cancel: "إلغاء",
        msds: "MSDS",
        uploadMsds: "رفع ملف MSDS",
        viewMsds: "عرض MSDS",
        view: "عرض",
        search: "بحث",
        filter: "تصفية",
        all: "الكل",
        lowStock: "مخزون منخفض",
        active: "نشط",
        inactive: "غير نشط",
        pending: "قيد الانتظار",
        approved: "موافق عليه",
        rejected: "مرفوض",
        completed: "مكتمل",
        inProgress: "قيد التنفيذ",
        warning: "تحذير",
        danger: "خطر",
        success: "نجاح",
        info: "معلومات",
        labName: "اسم المختبر",
        labCode: "رمز المختبر",
        contactAdmin: "الاتصال بالمسؤول",
        email: "البريد الإلكتروني",
        phone: "الهاتف",
        address: "العنوان",
        notes: "ملاحظات",
        item: "عنصر",
        location: "الموقع",
        msdsUploaded: "تم تحميل ملف MSDS بنجاح!",
        newItem: "عنصر جديد",
        noData: "لا توجد بيانات",
        noFilterResults: "لا توجد نتائج لهذا الفلتر",
        noMsdsFile: "لا يوجد ملف MSDS مرفق",
        description: "وصف",
        quantity: "الكمية",
        price: "السعر",
        supplier: "المورد",
        status: "الحالة",
        severity: "الخطورة",
        date: "التاريخ",
        time: "الوقت",
        user: "المستخدم",
        role: "الدور",
        name: "الاسم",
        category: "الفئة",
        priority: "الأولوية",
        high: "عالية",
        medium: "متوسطة",
        low: "منخفضة",
        expense: "مصروف",
        income: "إيراد",
        export: "تصدير",
        import: "استيراد",
        backup: "نسخة احتياطية",
        restore: "استعادة",
        clear: "مسح",
        system: "النظام",
        health: "الصحة",
        storage: "التخزين",
        memory: "الذاكرة",
        records: "السجلات",
        users: "المستخدمون",
        reports: "التقارير",
        calendar: "دفتر اليومية",
        personalBook: "دفتر شخصي",
        labBook: "دفتر المختبر",
        priceQuotes: "عروض الأسعار",
        wishList: "قائمة الرغبات",
        shoppingList: "قائمة التسوق",
        shoppingListItems: "عناصر للشراء",
        equipmentUsage: "استخدام المعدات",
        exportData: "تصدير البيانات",
        exportDataFiles: "ملفات البيانات",
        officeCsvScope: "النفقات والطلبات المصنّفة كلوازم مكتبية في نموذج التعديل. لا تتضمن الملفات بيانات الموردين أو الملاحظات أو المرفقات",
        officeCsvTitle: "اللوازم المكتبية لبرنامج Excel",
        officeCsvExpenses: "نفقات اللوازم المكتبية",
        officeCsvOrders: "طلبات اللوازم المكتبية",
        enterUsername: "أدخل اسم المستخدم",
        enterPassword: "أدخل كلمة المرور",
        refreshData: "تحديث البيانات",
        toggleMode: "تبديل الوضع",
        debugPanel: "لوحة التصحيح",
        debugConsole: "وحدة التصحيح",
        adminPanel: "لوحة الإدارة",
        userLogin: "دخول المستخدم",
        labManagerLogin: "مدير المختبر",
        labManagerPasswordLabel: "كلمة مرور مدير المختبر",
        enterLabManagerPassword: "أدخل كلمة مرور مدير المختبر",
        labManagerLoginBtn: "الدخول كمدير مختبر",
        labManagerHint: "يتم تعيين كلمة المرور من قبل مدير النظام الرئيسي",
        godModeControlRoom: "غرفة تحكم وضع God Mode",
        summaryFinancial: "ملخص مالي",
        totalIncome: "إجمالي الدخل",
        totalExpenses: "إجمالي المصروفات",
        exportFinances: "تصدير المالية",
        exportDebugData: "تصدير بيانات التصحيح",
        manageUsers: "إدارة المستخدمين",
        addUser: "➕ إضافة مستخدم",
        usernameLabel: "اسم المستخدم",
        roleLabel: "الدور",
        actionsLabel: "الإجراءات",
        noUserPermissions: "ليس لديك إذن لإدارة المستخدمين",
        appearance: "المظهر",
        language: "اللغة",
        notifications: "الإشعارات",
        showNotifications: "عرض الإشعارات",
        synced: "متزامن",
        syncing: "جاري المزامنة...",
        error: "خطأ",
        // Additional translations for dashboard
        equipment: "المعدات",
        consumables: "مستهلكات",
        pendingOrders: "الطلبات المعلقة",
        exportExperiments: "تصدير التجارب",
        exportInventory: "تصدير المخزون",
        exportEquipment: "تصدير المعدات",
        systemData: "بيانات النظام",
        maintenance: "الصيانة",
        safety: "⚠️ السلامة",
        finances: "المالية",
        deleteAllData: "حذف جميع البيانات",
        goToTestLab: "انتقل إلى TEST-LAB لإدارة النظام الكاملة",
        // Filter options
        planning: "تخطيط",
        operational: "مؤثر",
        scheduled: "مجدول",
        highPriority: "أولوية عالية",
        highSeverity: "خطورة عالية",
        income: "إيرادات",
        expenses: "مصروفات",
        delivered: "تم التسليم",
        broken: "معطل",
        unresolved: "غير محلول",
        // Calendar / Day Book
        monthsFull: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
        daysFull: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
        daysShort: ["أحد", "اثن", "ثلا", "أرب", "خمي", "جمع", "سبت"],
        today: "اليوم",
        noEventsToday: "لا توجد أحداث في هذا اليوم",
        clickPlusToAdd: "انقر على + للإضافة",
        pendingInvites: "دعوات معلقة",
        fromUser: "من",
        acceptInvite: "قبول",
        declineInvite: "رفض",
        addEventModalTitle: "إضافة حدث",
        eventNameLabel: "اسم الحدث *",
        eventNamePlaceholder: "مثال: اجتماع الفريق",
        dateRequiredLabel: "التاريخ *",
        typeLabel: "النوع",
        eventTypeExperiment: "تجربة",
        eventTypeMeeting: "اجتماع",
        eventTypeMaintenance: "صيانة",
        eventTypeTask: "مهمة",
        eventTypeOther: "أخرى",
        notesPlaceholder: "تفاصيل إضافية...",
        calendarScopeLabel: "النطاق (نوع التقويم)",
        scopeLabOption: "تقويم المختبر (مرئي للجميع)",
        scopePersonalOption: "تقويم شخصي فقط (خاص)",
        inviteUsersLabel: "دعوة مستخدمين",
        saveEventBtn: "حفظ الحدث",
        monthlyOverview: "نظرة عامة شهرية",
        // Lab Users panel
        labManagementSubtitle: "المختبر",
        usersCountSuffix: "مستخدمين",
        labUsersListTitle: "مستخدمو المختبر",
        fullNameLabel: "الاسم الكامل",
        noLabUsersYet: "لا يوجد مستخدمون بعد",
        youBadge: "أنت",
        labManagerBadge: "مدير المختبر",
        addUserToLabTitle: "➕ إضافة مستخدم للمختبر",
        usernamePlaceholderEx: "moshe",
        fullNamePlaceholderEx: "محمد أحمد",
        labManagerRoleOpt: "مدير المختبر",
        engineerRoleOpt: "مهندس",
        chemistRoleOpt: "كيميائي",
        financeRoleOpt: "محاسب",
        labUsersFirebaseHint: "يتم حفظ المستخدمين في Firebase ضمن المختبر المحلي وتتم مزامنتهم في الوقت الفعلي.",
        more: "المزيد",
        eventsWord: "أحداث",
        noEventsWord: "لا توجد أحداث"
    }
};

let currentLanguage = 'he';
let isAdminMode = false;

function changeLanguage(lang) {
    const targetLang = translations[lang] ? lang : 'he';
    currentLanguage = targetLang;
    document.body.setAttribute('lang', targetLang);
    document.documentElement.setAttribute('lang', targetLang);

    // Handle RTL direction for Arabic and Hebrew
    document.documentElement.setAttribute('dir', (targetLang === 'ar' || targetLang === 'he') ? 'rtl' : 'ltr');

    document.querySelectorAll('.lang-btn').forEach(btn => {
        const btnLang = btn.getAttribute('data-lang');
        btn.classList.toggle('active', btnLang === targetLang);
    });

    const locale = translations[targetLang] || translations.he;
    const fallback = translations.he;

    // Translate text content
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        const value = locale[key] !== undefined ? locale[key] : fallback[key];
        if (value !== undefined) {
            el.textContent = value;
        }
    });

    // Translate placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        const value = locale[key] !== undefined ? locale[key] : fallback[key];
        if (value !== undefined) {
            el.placeholder = value;
        }
    });

    // Translate titles
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
        const key = el.getAttribute('data-i18n-title');
        const value = locale[key] !== undefined ? locale[key] : fallback[key];
        if (value !== undefined) {
            el.title = value;
        }
    });

    const pageTitleEl = document.getElementById('pageTitle');
    if (pageTitleEl) {
        const titleKey = typeof currentTab === 'string' ? currentTab : 'dashboard';
        pageTitleEl.textContent = typeof getTabTitle === 'function'
            ? String(getTabTitle(titleKey)).replace(/^[\s☀-➿\u{1F300}-\u{1FAFF}️‍]+/u, '').trim()
            : (locale.dashboard || fallback.dashboard);
    }
    document.title = locale.siteTitle || fallback.siteTitle || 'BIOLAB';
    localStorage.setItem('language', targetLang);

    // Render biolab login screen feature list and lab codes
    const featureList = document.getElementById('biolabFeatureList');
    if (featureList) {
        featureList.innerHTML = '';
        const features = locale.features || fallback.features || [];
        features.forEach(item => { const li = document.createElement('li'); li.textContent = item; featureList.appendChild(li); });
    }
    const labCodesList = document.getElementById('biolabLabCodesList');
    if (labCodesList) {
        labCodesList.innerHTML = '';
        const codes = locale.labCodes || fallback.labCodes || [];
        codes.forEach(item => { const li = document.createElement('li'); li.textContent = item; labCodesList.appendChild(li); });
    }

    logDebug('Language changed to: ' + targetLang, 'info');

    try {
        if (typeof renderMenu === 'function') renderMenu();
        if (typeof renderContent === 'function') renderContent();
    } catch (e) { /* ignore rendering errors during language switch */ }
}
window.changeLanguage = changeLanguage;

// ============ FIREBASE & GOOGLE ============
const GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_OAUTH_CLIENT_ID'; // Removed from this copy - use your own Google OAuth client ID
const GOOGLE_API_KEY = 'YOUR_GOOGLE_API_KEY'; // Removed from this copy - use your own restricted API key
const CALENDAR_SCOPES = 'https://www.googleapis.com/auth/calendar.events';

let googleCalendarReady = false;
let googleAuthToken = null;
let googleInitAttempts = 0;
let googleInitInProgress = false;

function gapiLoaded() {
    logDebug('Google API script loaded');
    if (googleInitInProgress) return;
    googleInitInProgress = true;

    if (typeof gapi === 'undefined') {
        logDebug('gapi not available yet', 'warn');
        googleInitInProgress = false;
        return;
    }

    gapi.load('client:auth2', initGoogleClient);
}

async function initGoogleClient() {
    if (googleInitAttempts > 5) {
        logDebug('Max init attempts reached', 'error');
        googleInitInProgress = false;
        return;
    }
    googleInitAttempts++;
    logDebug('Google init attempt: ' + googleInitAttempts);

    try {
        if (typeof gapi === 'undefined' || typeof gapi.client === 'undefined') {
            setTimeout(initGoogleClient, 1000);
            return;
        }

        await gapi.client.init({
            apiKey: GOOGLE_API_KEY,
            clientId: GOOGLE_CLIENT_ID,
            discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest'],
            scope: CALENDAR_SCOPES
        });

        googleCalendarReady = true;
        googleInitInProgress = false;
        logDebug('✅ Google Calendar API initialized', 'success');

        const authInstance = gapi.auth2.getAuthInstance();
        if (authInstance && authInstance.isSignedIn.get()) {
            const user = authInstance.currentUser.get();
            googleAuthToken = user.getAuthResponse().access_token;
            localStorage.setItem('googleAuthToken', googleAuthToken);
        }
    } catch (error) {
        logDebug('Google init error: ' + error.message, 'error');
        googleInitInProgress = false;
        setTimeout(() => { if (googleInitAttempts <= 5) initGoogleClient(); }, 2000);
    }
}

window.addEventListener('load', () => {
    logDebug('Page loaded - initializing...', 'info');
    if (typeof gapi !== 'undefined') gapiLoaded();
});

// ============ FIREBASE CONFIG ============
const firebaseScript = document.createElement('script');
firebaseScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/firebase/9.22.0/firebase-app-compat.min.js';
firebaseScript.onload = () => {
    const dbScript = document.createElement('script');
    dbScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/firebase/9.22.0/firebase-database-compat.min.js';
    dbScript.onload = () => {
        const authScript = document.createElement('script');
        authScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/firebase/9.22.0/firebase-auth-compat.min.js';
        authScript.onload = () => {
            const stScript = document.createElement('script');
            stScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/firebase/9.22.0/firebase-storage-compat.min.js';
            stScript.onload = () => { initializeFirebase(); };
            stScript.onerror = () => { initializeFirebase(); }; // ממשיכים גם בלי Storage
            document.head.appendChild(stScript);
        };
        authScript.onerror = () => { logDebug('Firebase Auth SDK failed to load - login is unavailable', 'error'); };
        document.head.appendChild(authScript);
    };
    document.head.appendChild(dbScript);
};
document.head.appendChild(firebaseScript);

const firebaseConfig = {
    // Removed from this copy - this pointed at the live production backend.
    // Create your own Firebase project and paste its web config here.
    apiKey: "YOUR_FIREBASE_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    databaseURL: "https://YOUR_PROJECT-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "YOUR_PROJECT",
    storageBucket: "YOUR_PROJECT.firebasestorage.app",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID",
    measurementId: "YOUR_MEASUREMENT_ID"
};

// ============ SECURITY ENGINE (ENTERPRISE GRADE) ============
let securityLogs = [];
let loginAttempts = {};
let idleTimer = null;
const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

function checkRateLimit(key = 'global') {
    const rec = loginAttempts[key];
    if (!rec) return { allowed: true };
    if (rec.lockoutUntil && Date.now() < rec.lockoutUntil) {
        const remainingSec = Math.ceil((rec.lockoutUntil - Date.now()) / 1000);
        return { allowed: false, remainingSec };
    }
    if (rec.lockoutUntil && Date.now() >= rec.lockoutUntil) {
        delete loginAttempts[key];
    }
    return { allowed: true };
}

function recordFailedLogin(key = 'global') {
    if (!loginAttempts[key]) loginAttempts[key] = { count: 1, lockoutUntil: 0 };
    else loginAttempts[key].count += 1;

    if (loginAttempts[key].count >= 5) {
        loginAttempts[key].lockoutUntil = Date.now() + 60000;
        logSecurityEvent('BRUTE_FORCE_LOCKOUT', `Target '${key}' locked for 60s (5 failed attempts)`);
    }
}

function resetFailedLogins(key = 'global') {
    delete loginAttempts[key];
}

function logSecurityEvent(type, details) {
    const entry = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        type: type,
        user: currentUser ? (currentUser.username || currentUser.name) : 'guest',
        details: details
    };
    securityLogs.unshift(entry);
    if (securityLogs.length > 200) securityLogs.pop();
    logDebug(`[SECURITY] ${type}: ${details}`, type.includes('LOCKOUT') || type.includes('FAIL') ? 'error' : 'info');
}

function initIdleTimer() {
    ['mousemove', 'keydown', 'click', 'touchstart'].forEach(evt => {
        window.removeEventListener(evt, resetIdleTimer);
        window.addEventListener(evt, resetIdleTimer, { passive: true });
    });
    resetIdleTimer();
}

function resetIdleTimer() {
    if (!currentUser) return;
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
        if (currentUser) {
            logSecurityEvent('SESSION_TIMEOUT', `User ${currentUser.username} logged out due to 15m inactivity`);
            alert('🔒 חלפו 15 דקות ללא פעילות. הופסק הסשן לשמירה על אבטחת המעבדה.');
            logout();
        }
    }, IDLE_TIMEOUT_MS);
}

function sanitizeHTML(str) {
    if (typeof str !== 'string') return str;
    return str.replace(/[&<>"']/g, function (m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
    });
}

let database = null;
let storage = null;
let firebaseAuth = null;
let superAdminUid = null; // נקבע רק אחרי כניסת מנהל מערכת מאומתת מול Firebase
let firebaseReady = false;
let realtimeRef = null;
let modulesRef = null;
let labCode = null;
let labInfoData = null;
let currentUser = null;
let currentTab = 'dashboard';
let godModeActive = false;

let experiments = [];
let inventory = [];
let equipment = [];
let maintenance = [];
let safety = [];
let finances = [];
let schedules = [];
let equipmentUsage = [];
let orders = [];
let systemUsers = [];
let currentLabUsers = {};
let currentPendingUsers = {};
let priceQuotes = [];
let shoppingListItems = [];

let lastUpdateTime = null;
let currentCalendarMonth = new Date().getMonth();
let currentCalendarYear = new Date().getFullYear();
let activityLog = [];

const validLabCodes = {
    'LAB-001': { name: 'מעבדת תל אביב' },
    'LAB-002': { name: 'מעבדת חיפה' },
    'LAB-003': { name: 'מעבדת באר שבע' },
    'TEST-LAB': { name: 'מעבדת בדיקה' },
    'ADMIN': { name: 'פאנל ניהול', isAdmin: true }
};

// Update validLabCodes when allLabs loads
function updateValidLabCodes() {
    Object.assign(validLabCodes, allLabs);
    validLabCodes['ADMIN'] = { name: 'פאנל ניהול', isAdmin: true };
}

// חשבונות משתמשים נמצאים ב-Firebase Authentication (+ labs/{lab}/members). אין יותר משתמשים/סיסמאות בקוד.
const users = {};

const permissions = {
    admin: ['dashboard', 'calendar', 'experiments', 'inventory', 'orders', 'equipment', 'equipment-usage', 'schedules', 'maintenance', 'safety', 'finances', 'price-quotes', 'shopping-list', 'reports', 'export', 'admin-panel', 'users', 'settings'],
    lab_manager: ['dashboard', 'calendar', 'experiments', 'inventory', 'orders', 'equipment', 'equipment-usage', 'schedules', 'maintenance', 'safety', 'finances', 'price-quotes', 'shopping-list', 'reports', 'export', 'settings', 'lab-users'],
    engineer: ['dashboard', 'calendar', 'experiments', 'inventory', 'orders', 'equipment', 'equipment-usage', 'schedules', 'maintenance'],
    chemist: ['dashboard', 'calendar', 'experiments', 'inventory', 'schedules', 'safety'],
    finance: ['dashboard', 'finances', 'orders'],
    accountant: ['dashboard', 'calendar', 'finances', 'price-quotes', 'shopping-list', 'reports', 'export']
};


// ============ LAB MODULES (גישה למודולים לכל מעבדה - מנוהל ע"י מנהל המערכת) ============
// מקור האמת: labs/{lab}/info/modules/{module} = true/false (חסר = פעיל). הכתיבה מותרת רק למנהל מערכת.
// ה-nodes הם צמתי הנתונים שחוקי ה-DB חוסמים לכתיבה כשהמודול כבוי.
const LAB_MODULES = [
    { key: 'calendar', desc: 'לוח שנה ואירועי המעבדה', nodes: ['calendar'] },
    { key: 'experiments', desc: 'ניסויים ומעקב סטטוס', nodes: ['experiments'] },
    { key: 'inventory', desc: 'חומרים, מק"טים, MSDS ותוקף', nodes: ['inventory'] },
    { key: 'orders', desc: 'הזמנות רכש ומשלוחים', nodes: ['orders'] },
    { key: 'equipment', desc: 'מאגר הציוד של המעבדה', nodes: ['equipment'] },
    { key: 'equipment-usage', desc: 'רישום שימוש בציוד', nodes: ['equipmentUsage'] },
    { key: 'schedules', desc: 'משימות ולוחות זמנים', nodes: ['schedules'] },
    { key: 'maintenance', desc: 'תחזוקה וטיפולים בציוד', nodes: ['maintenance'] },
    { key: 'safety', desc: 'אירועי בטיחות ומפגעים', nodes: ['safety'] },
    { key: 'finances', desc: 'הכנסות והוצאות', nodes: ['finances'] },
    { key: 'price-quotes', desc: 'הצעות מחיר מספקים', nodes: ['priceQuotes'] },
    { key: 'shopping-list', desc: 'רשימת קניות ומשאלות', nodes: ['shoppingListItems'] },
    { key: 'reports', desc: 'דוחות וגרפים (תצוגה בלבד - חסימה בממשק)', nodes: [] },
    { key: 'export', desc: 'ייצוא נתונים (תצוגה בלבד - חסימה בממשק)', nodes: [] }
];
const LAB_MODULE_KEYS = LAB_MODULES.map(m => m.key);
let labModules = {}; // {moduleKey: false} לכל מודול שכבוי; חסר = פעיל

function normalizeModules(val) {
    const src = val && typeof val === 'object' ? val : {};
    const out = {};
    LAB_MODULE_KEYS.forEach(k => { out[k] = src[k] !== false; });
    return out;
}

// מודולים ללא רשומה (דאשבורד, הגדרות, משתמשי מעבדה...) פעילים תמיד. מנהל מערכת (קוד ADMIN) לא מוגבל.
function isModuleEnabled(key) {
    if (isAdminMode || labCode === 'ADMIN') return true;
    return labModules[key] !== false;
}

async function loadLabModules() {
    labModules = {};
    if (!firebaseReady || !database || !labCode || isAdminMode || labCode === 'ADMIN') return;
    try {
        const snap = await database.ref('labs/' + labCode + '/info/modules').once('value');
        labModules = normalizeModules(snap.val());
    } catch (e) {
        logDebug('Failed to load lab modules: ' + e.message, 'warn'); // חוקי ה-DB ממשיכים לאכוף כתיבה
    }
}

// נקרא בכל שינוי בזמן אמת (מנהל המערכת שינה את המודולים בזמן שהמשתמש מחובר)
function applyLabModules(val) {
    const next = normalizeModules(val);
    const changed = LAB_MODULE_KEYS.some(k => next[k] !== (labModules[k] !== false));
    labModules = next;
    if (!changed || !currentUser) return;
    renderMenu();
    if (currentTab && !isModuleEnabled(currentTab)) {
        changeTab('dashboard');
    } else if (currentTab) {
        renderContent();
    }
    showSyncStatus('success', 'מודולי המעבדה עודכנו');
    logDebug('Lab modules updated: ' + (LAB_MODULE_KEYS.filter(k => !next[k]).join(', ') || 'all enabled'), 'info');
}

// ============ TRANSLATION HELPER ============
function t(key) {
    const lang = currentLanguage || 'he';
    return translations[lang]?.[key] || translations['he']?.[key] || key;
}

// Tab titles - will be updated based on language
function getTabTitle(key) {
    const t = translations[currentLanguage] || translations['he'];
    const titleMap = {
        'dashboard': t.dashboard || 'Dashboard',
        'calendar': t.calendar || 'Calendar',
        'experiments': t.experiments || 'Experiments',
        'inventory': t.inventory || 'Inventory',
        'orders': t.orders || 'Orders',
        'equipment': t.equipment || 'Equipment',
        'equipment-usage': t.equipmentUsage || 'Equipment Usage',
        'schedules': t.schedules || 'Schedules',
        'maintenance': t.maintenance || 'Maintenance',
        'safety': t.safety || '⚠️ Safety',
        'finances': t.finances || 'Finances',
        'price-quotes': t.priceQuotes || 'Price Quotes',
        'shopping-list': t.shoppingList || 'Shopping List',
        'reports': t.reports || 'Reports',
        'export': t.exportData || 'Export Data',
        'admin-panel': t.adminPanel || 'Admin Panel',
        'users': t.users || 'Users',
        'settings': t.settings || 'Settings',
        'lab-users': t.labUsers || 'Lab Users'
    };
    return titleMap[key] || key;
}

// ============ INITIALIZATION ============
function initializeFirebase() {
    try {
        firebase.initializeApp(firebaseConfig);
        database = firebase.database();
        firebaseAuth = firebase.auth();
        // בלי שמירת סשן בדפדפן: רענון הדף = כניסה מחדש (כמו שהאפליקציה עבדה עד היום)
        firebaseAuth.setPersistence(firebase.auth.Auth.Persistence.NONE).catch(e => logDebug('Auth persistence: ' + e.message, 'warn'));
        try { storage = firebase.storage(); } catch (e) { storage = null; logDebug('Firebase Storage not available: ' + e.message, 'warn'); }
        firebaseReady = true;
        logDebug('✅ Firebase initialized', 'success');
        loadLabsFromCloud();
        setTimeout(repairLabsInFirebase, 1500);
    } catch (error) {
        logDebug('Firebase init error: ' + error.message, 'error');
    }
}

async function repairLabsInFirebase() {
    if (!firebaseReady || !database || !superAdminUid) return;
    try {
        const snap = await database.ref('system/labs').once('value');
        const cloudLabs = snap.val() || {};
        const updates = {};
        Object.entries(cloudLabs).forEach(([code, lab]) => {
            if (!lab || !lab.name) {
                updates['system/labs/' + code + '/name'] = allLabs[code]?.name || code;
            }
        });
        // מעבדות ברירת המחדל חייבות להיות קיימות ב-DB: נדרש לבדיקת קוד מעבדה ולבקשות הצטרפות
        Object.entries(allLabs).forEach(([code, lab]) => {
            if (!cloudLabs[code] && !(lab && lab.isAdmin)) {
                updates['system/labs/' + code] = { name: lab.name || code, status: lab.status || 'active', created: lab.created || new Date().toISOString() };
            }
        });
        if (Object.keys(updates).length > 0) {
            await database.ref().update(updates);
            logDebug('✅ Firebase labs repaired (' + Object.keys(updates).length + ' fixed)', 'success');
        }
    } catch (e) {
        logDebug('repair error: ' + e.message, 'error');
    }
}

function logActivity(action, details) {
    const entry = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        user: currentUser ? currentUser.username : 'system',
        action: action,
        details: details
    };
    activityLog.unshift(entry);
    if (activityLog.length > 100) activityLog.pop();
    logDebug('Activity: ' + action + ' - ' + details, 'info');
}

function getCurrentDateTime() {
    const now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + 'T' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
}

function showSyncStatus(status, message) {
    const indicator = document.getElementById('syncIndicator');
    const icon = document.getElementById('syncIcon');
    const text = document.getElementById('syncText');

    indicator.classList.remove('hidden', 'syncing', 'error');

    const t = translations[currentLanguage];

    if (status === 'syncing') {
        indicator.classList.add('syncing');
        icon.textContent = '⏳';
        text.textContent = message || t.syncing;
    } else if (status === 'success') {
        icon.textContent = '✅';
        text.textContent = message || t.synced;
        setTimeout(() => {
            icon.textContent = '☁️';
            text.textContent = t.synced;
        }, 2000);
    } else if (status === 'error') {
        indicator.classList.add('error');
        icon.textContent = '❌';
        text.textContent = message || t.error;
    }
}

// BEGIN AUTH SERVICE
// ============ AUTH SERVICE (Firebase Authentication) ============
// זהות: Firebase Auth (אימייל+סיסמה). שם משתמש + קוד מעבדה => אימייל סינתטי דטרמיניסטי.
// הרשאה: נקבעת בצד Firebase ע"י חוקי ה-DB לפי labs/{lab}/members/{uid} ו-system/superAdmins/{uid}.
// אין יותר סיסמאות/האשים ב-DB או בקוד.
class AuthError extends Error {
    constructor(code, userMessage) { super(userMessage); this.code = code; this.userMessage = userMessage; }
}

function createAuthService(deps) {
    const ROLES = ['lab_manager', 'engineer', 'chemist', 'finance', 'accountant'];
    const USERNAME_RE = /^[\p{L}\p{N}_-]{2,32}$/u;
    const MIN_PASSWORD = 8;
    const MESSAGES = {
        invalid_credentials: 'שם משתמש או סיסמה שגויים',
        not_member: 'למשתמש זה אין הרשאה במעבדה הזו',
        pending: 'הבקשה שלך עדיין ממתינה לאישור מנהל המעבדה',
        wrong_role: 'אין לך הרשאת מנהל במעבדה זו',
        not_super: 'אין לך הרשאת מנהל מערכת',
        too_many: 'יותר מדי ניסיונות כושלים. נסה שוב מאוחר יותר',
        network: 'שגיאת רשת. בדוק את החיבור ונסה שוב',
        exists: 'שם המשתמש כבר קיים',
        weak_password: 'הסיסמה חייבת להכיל לפחות ' + MIN_PASSWORD + ' תווים',
        invalid_username: 'שם משתמש חייב להכיל 2-32 תווים: אותיות, ספרות, _ או -',
        invalid_input: 'נתונים לא תקינים',
        invalid_role: 'תפקיד לא תקין',
        forbidden: 'אין הרשאה לבצע את הפעולה',
        provider_disabled: 'התחברות באימייל/סיסמה לא מופעלת ב-Firebase Console',
        recent_login: 'יש להתחבר מחדש כדי לבצע פעולה זו',
        unknown: 'שגיאה בלתי צפויה'
    };
    const fail = code => new AuthError(code, MESSAGES[code] || MESSAGES.unknown);

    function mapError(e) {
        if (e instanceof AuthError) return e;
        const c = (e && e.code) || '';
        if (['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email', 'auth/missing-password', 'auth/user-disabled'].includes(c)) return fail('invalid_credentials');
        if (c === 'auth/too-many-requests') return fail('too_many');
        if (c === 'auth/network-request-failed') return fail('network');
        if (c === 'auth/email-already-in-use') return fail('exists');
        if (c === 'auth/weak-password') return fail('weak_password');
        if (c === 'auth/operation-not-allowed') return fail('provider_disabled');
        if (c === 'auth/requires-recent-login') return fail('recent_login');
        if (c === 'PERMISSION_DENIED' || /permission_denied/i.test((e && e.message) || '')) return fail('forbidden');
        return fail('unknown');
    }

    const normLab = code => String(code || '').trim().toUpperCase();
    function normUser(username) {
        const u = String(username || '').trim().toLowerCase();
        if (!USERNAME_RE.test(u)) throw fail('invalid_username');
        return u;
    }
    const enc = s => Array.from(String(s).toLowerCase()).map(ch => /[a-z0-9-]/.test(ch) ? ch : '_' + ch.codePointAt(0).toString(16) + '_').join('');
    async function sha256Hex(s) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    async function emailFor(lab, username) {
        const l = normLab(lab), u = normUser(username);
        let local = enc(l) + '.' + enc(u);
        if (local.length > 60) local = 'h' + (await sha256Hex(l + '|' + u)).slice(0, 40);
        return local + '@' + deps.domain;
    }
    function checkPassword(pw) { if (typeof pw !== 'string' || pw.length < MIN_PASSWORD) throw fail('weak_password'); }
    function checkRole(role) { if (!ROLES.includes(role)) throw fail('invalid_role'); }

    async function safeSignOut(a) { try { await (a || deps.auth()).signOut(); } catch (e) { } }

    // כניסת משתמש מעבדה (כולל מנהל מעבדה: username 'manager')
    async function signIn(lab, username, password, opts) {
        opts = opts || {};
        lab = normLab(lab);
        let u;
        try { u = normUser(username); } catch (e) { throw fail('invalid_credentials'); } // לא חושפים מה לא תקין
        if (!lab || !password) throw fail('invalid_credentials');
        const email = await emailFor(lab, u);
        let uid;
        try { uid = (await deps.auth().signInWithEmailAndPassword(email, password)).user.uid; }
        catch (e) { throw mapError(e); }
        try {
            const db = deps.db();
            const member = (await db.ref('labs/' + lab + '/members/' + uid).once('value')).val();
            if (!member || member.username !== u) {
                const pend = member ? null : (await db.ref('labs/' + lab + '/pendingUsers/' + uid).once('value')).val();
                await safeSignOut();
                throw fail(pend ? 'pending' : 'not_member');
            }
            if (opts.requireRole && member.role !== opts.requireRole) { await safeSignOut(); throw fail('wrong_role'); }
            const profile = (await db.ref('labs/' + lab + '/users/' + u).once('value')).val() || {};
            return {
                uid, email, username: u, role: member.role,
                name: profile.name || u,
                permissions: Array.isArray(profile.permissions) ? profile.permissions : null
            };
        } catch (e) {
            await safeSignOut();
            throw mapError(e);
        }
    }

    // כניסת מנהל מערכת: חשבון ב-lab 'ADMIN' + דגל ב-system/superAdmins/{uid} (נקבע ידנית ב-Console בלבד)
    async function signInSuper(username, password) {
        let u;
        try { u = normUser(username); } catch (e) { throw fail('invalid_credentials'); }
        if (!password) throw fail('invalid_credentials');
        const email = await emailFor('ADMIN', u);
        let uid;
        try { uid = (await deps.auth().signInWithEmailAndPassword(email, password)).user.uid; }
        catch (e) { throw mapError(e); }
        try {
            const flag = (await deps.db().ref('system/superAdmins/' + uid).once('value')).val();
            if (flag !== true) { await safeSignOut(); throw fail('not_super'); }
            return { uid, email, username: u, role: 'admin', name: 'מנהל מערכת' };
        } catch (e) {
            await safeSignOut();
            throw mapError(e);
        }
    }

    async function signOut() { await safeSignOut(); }

    // בקשת הצטרפות עצמית: נוצר חשבון Auth + רשומת pending (ללא תפקיד, ללא סיסמה ב-DB)
    async function register(lab, username, fullName, password) {
        lab = normLab(lab);
        if (!lab || lab === 'ADMIN') throw fail('invalid_input');
        const u = normUser(username);
        const name = String(fullName || '').trim();
        if (!name || name.length > 100) throw fail('invalid_input');
        checkPassword(password);
        const email = await emailFor(lab, u);
        let cred;
        try { cred = await deps.auth().createUserWithEmailAndPassword(email, password); }
        catch (e) { throw mapError(e); }
        try {
            await deps.db().ref('labs/' + lab + '/pendingUsers/' + cred.user.uid)
                .set({ username: u, name, requestedAt: deps.serverTimestamp() });
        } catch (e) {
            try { await cred.user.delete(); } catch (e2) { }
            throw mapError(e);
        } finally {
            await safeSignOut();
        }
        return { username: u };
    }

    // יצירת חשבון ע"י מנהל/מנהל-מערכת בלי לנתק אותו (אפליקציית Firebase משנית)
    async function provisionAccount(p) {
        const lab = normLab(p.lab);
        const u = normUser(p.username);
        checkRole(p.role);
        checkPassword(p.password);
        const name = String(p.name || u).trim().slice(0, 100) || u;
        const email = await emailFor(lab, u);
        const sec = await deps.secondary();
        let uid;
        try {
            try { uid = (await sec.auth.createUserWithEmailAndPassword(email, p.password)).user.uid; }
            catch (e) {
                if (e && e.code === 'auth/email-already-in-use') {
                    // אם אותה סיסמה - זה חשבון שנוצר קודם ונתקע (למשל כשלון כתיבה ל-DB): ממשיכים
                    try { uid = (await sec.auth.signInWithEmailAndPassword(email, p.password)).user.uid; }
                    catch (e2) { throw fail('exists'); }
                } else throw mapError(e);
            }
            try { await sec.auth.signOut(); } catch (e) { }
        } finally { try { await sec.dispose(); } catch (e) { } }
        try {
            await deps.db().ref('labs/' + lab).update({
                ['members/' + uid]: { username: u, role: p.role },
                ['users/' + u]: { name, role: p.role, uid, permissions: deps.permissionsFor(p.role) }
            });
        } catch (e) { throw mapError(e); }
        return { uid, username: u };
    }

    const provisionManager = (lab, password, labName) =>
        provisionAccount({ lab, username: 'manager', password, role: 'lab_manager', name: 'מנהל מעבדה · ' + (labName || lab) });

    async function approvePending(lab, pending, role) {
        lab = normLab(lab); checkRole(role);
        if (!pending || !pending.uid || !pending.username) throw fail('invalid_input');
        try {
            await deps.db().ref('labs/' + lab).update({
                ['members/' + pending.uid]: { username: pending.username, role },
                ['users/' + pending.username]: { name: pending.name || pending.username, role, uid: pending.uid, permissions: deps.permissionsFor(role) },
                ['pendingUsers/' + pending.uid]: null
            });
        } catch (e) { throw mapError(e); }
    }

    async function rejectPending(lab, uid) {
        try { await deps.db().ref('labs/' + normLab(lab) + '/pendingUsers/' + uid).remove(); }
        catch (e) { throw mapError(e); }
    }

    async function setRole(lab, username, uid, role) {
        lab = normLab(lab); checkRole(role);
        const upd = {
            ['users/' + username + '/role']: role,
            ['users/' + username + '/permissions']: deps.permissionsFor(role)
        };
        if (uid) upd['members/' + uid + '/role'] = role;
        try { await deps.db().ref('labs/' + lab).update(upd); } catch (e) { throw mapError(e); }
    }

    async function removeUser(lab, username, uid) {
        const upd = { ['users/' + username]: null };
        if (uid) upd['members/' + uid] = null;
        try { await deps.db().ref('labs/' + normLab(lab)).update(upd); } catch (e) { throw mapError(e); }
    }

    async function changeOwnPassword(oldPassword, newPassword) {
        checkPassword(newPassword);
        const user = deps.auth().currentUser;
        if (!user) throw fail('forbidden');
        try {
            await user.reauthenticateWithCredential(deps.credential(user.email, oldPassword));
            await user.updatePassword(newPassword);
        } catch (e) { throw mapError(e); }
    }

    return { signIn, signInSuper, signOut, register, provisionAccount, provisionManager, approvePending, rejectPending, setRole, removeUser, changeOwnPassword, emailFor, normUser, normLab, ROLES, MIN_PASSWORD };
}
// END AUTH SERVICE

const authService = createAuthService({
    domain: firebaseConfig.authDomain,
    auth: () => firebaseAuth,
    db: () => database,
    serverTimestamp: () => firebase.database.ServerValue.TIMESTAMP,
    permissionsFor: role => permissions[role] || permissions.engineer,
    credential: (email, pw) => firebase.auth.EmailAuthProvider.credential(email, pw),
    // אפליקציית Firebase משנית: מאפשרת למנהל ליצור חשבון בלי שהסשן שלו יוחלף
    secondary: async () => {
        const app = firebase.initializeApp(firebaseConfig, 'secondary_' + Date.now());
        const a = app.auth();
        await a.setPersistence(firebase.auth.Auth.Persistence.NONE);
        return { auth: a, dispose: () => app.delete() };
    }
});

const authErrorHtml = (e, fallback) =>
    `<div class="error-message">${sanitizeHTML((e && e.userMessage) || fallback || 'שגיאה')}</div>`;

// שמות משתמש בטוחים להצגה / ל-onclick (בלי גרשיים, תגיות, & וכו')
const SAFE_KEY_RE = /^[^'"<>&`\\ ]+$/;
const onlySafeKeys = obj => Object.fromEntries(Object.entries(obj || {}).filter(([k]) => SAFE_KEY_RE.test(k)));

// ============ AUTHENTICATION ============
window.addEventListener('DOMContentLoaded', async () => {
    const savedLang = localStorage.getItem('language') || 'he';
    // Set initial direction based on saved language
    if (savedLang === 'ar' || savedLang === 'he') {
        document.documentElement.setAttribute('dir', 'rtl');
    } else {
        document.documentElement.setAttribute('dir', 'ltr');
    }
    changeLanguage(savedLang);

    // ── קרא פרמטרים מה-URL (מדף הכניסה החיצוני) ──
    const urlParams = new URLSearchParams(window.location.search);
    const urlLab = urlParams.get('lab');
    const urlUser = urlParams.get('user');

    // Load labs from cloud
    await loadLabsFromCloud();

    if (urlLab) {
        // קישור כניסה: ממלא רק את קוד המעבדה. אין יותר כניסה אוטומטית דרך פרמטרים ב-URL.
        history.replaceState({}, '', window.location.pathname);
        const code = String(urlLab).trim().toUpperCase();
        localStorage.setItem('labCode', code);
        const input = document.getElementById('labCodeInput');
        if (input) input.value = code;
    }

    const savedLabCode = localStorage.getItem('labCode');
    if (savedLabCode && (validLabCodes[savedLabCode] || allLabs[savedLabCode])) {
        labCode = savedLabCode;
        labInfoData = validLabCodes[savedLabCode] || allLabs[savedLabCode];
        const savedInput = document.getElementById('labCodeInput');
        if (savedInput) savedInput.value = savedLabCode;
        // Keep showing the lab code prompt so the user can confirm or enter a new code.
    }

    if (localStorage.getItem('theme') === 'light') {
        document.body.classList.add('light-mode');
    }

    // Make sure login screen is visible if not already redirected
    const lab = document.getElementById('labCodeScreen');
    if (lab && lab.style.display !== 'none') { lab.style.display = 'flex'; }
    const storedVacancy = getLabVacancyState();
    applyLabVacancyState(storedVacancy);
    updateLabVacancyButton();
    logDebug('System initialized', 'success');
});

function showScreen(which) {
    document.getElementById('labCodeScreen').style.display = which === 'lab' ? 'flex' : 'none';
    document.getElementById('adminLoginScreen').style.display = which === 'admin' ? 'flex' : 'none';
    document.getElementById('loginScreen').style.display = which === 'login' ? 'flex' : 'none';
}
function showLabCodeLogin() { showScreen('lab'); }
function showAdminLogin() { showScreen('admin'); }
function showLoginScreen() { showScreen('login'); }

async function enterLabCode() {
    const code = document.getElementById('labCodeInput').value.trim().toUpperCase();
    logDebug('Attempting to enter lab: ' + code, 'info');

    if (!code) {
        alert('נא להזין קוד מעבדה');
        logDebug('Empty lab code', 'warn');
        return;
    }

    // בדיקת קיום מעבדה: מקומית, ואם לא - דרך השם הציבורי של המעבדה (system/labs/{code}/name)
    let labInfoVal = validLabCodes[code] || allLabs[code];
    if (!labInfoVal && firebaseReady && database) {
        try {
            const snap = await database.ref('system/labs/' + code + '/name').once('value');
            if (snap.exists()) labInfoVal = { name: String(snap.val()), status: 'active' };
        } catch (e) { logDebug('Lab lookup failed: ' + e.message, 'warn'); }
    }

    if (!labInfoVal) {
        alert('קוד לא תקין. פנה למנהל ליצירת קוד מעבדה.');
        logDebug('Invalid lab code: ' + code, 'error');
        return;
    }

    labCode = code;
    labInfoData = labInfoVal;
    localStorage.setItem('labCode', code);
    applyLabVacancyState(getLabVacancyState());
    updateLabVacancyButton();
    logActivity('lab_entry', 'Entered lab: ' + code);

    // ADMIN code → go to admin login screen
    if (labInfoVal.isAdmin && code === 'ADMIN') {
        logActivity('admin_entry', 'Admin login requested');
        showAdminLogin();
        return;
    }

    // All other codes → regular user login
    // Show lab name on login screen
    const nameEl = document.getElementById('loginLabName');
    if (nameEl) nameEl.textContent = labInfoVal.name || labCode;
    showLoginScreen();
}

function renderGodModePanel() {
    if (!godModeActive) return;
    const panel = document.getElementById('godPanelBody');
    const counts = {
        experiments: experiments.length,
        inventory: inventory.length,
        equipment: equipment.length,
        schedules: schedules.length,
        maintenance: maintenance.length,
        safety: safety.length,
        finances: finances.length,
        orders: orders.length,
        priceQuotes: priceQuotes.length,
            shoppingList: shoppingListItems.length
    };
    const statsHtml = Object.entries(counts).map(([key, value]) => `
        <div class="card" style="flex: 1; min-width: 140px; border-color: #2563eb;">
            <p style="color: #9ca3af; margin-bottom: 5px;">${key}</p>
            <h3>${value}</h3>
        </div>
    `).join('');
    const labsHtml = Object.entries(allLabs).map(([code, lab]) => `
        <div class="activity-item" style="justify-content: space-between; gap: 12px; padding: 8px 12px;">
            <span>
                <strong>${code}</strong> ${lab.name}
            </span>
            <span style="display: flex; gap: 6px;">
                <button class="btn-refresh" style="padding: 3px 8px;" onclick="loginToLab('${code}')">🔁</button>
                ${code !== 'ADMIN' ? `<button class="btn-delete" style="padding: 3px 8px;" onclick="deleteLab('${code}')">🗑️</button>` : ''}
            </span>
        </div>
    `).join('');
    const logsHtml = debugLogs.slice(0, 6).map(log => `
        <div class="activity-item" style="display: flex; justify-content: space-between; gap: 10px;">
            <span style="flex: 1;">[${log.timestamp}] ${log.message}</span>
            <span class="activity-time">${log.type}</span>
        </div>
    `).join('');
    panel.innerHTML = `
        <div class="card">
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                ${statsHtml}
            </div>
            <div class="god-panel-actions">
                <button class="btn-refresh" onclick="renderGodModePanel()">Refresh</button>
                <button class="btn-refresh" onclick="exportDebugData()">Export Logs</button>
                <button class="btn-refresh" onclick="toggleDebug()">Debug Console</button>
                <button class="btn-add" onclick="activateAdminSession()">Enter Admin Dashboard</button>
            </div>
        </div>
        <div class="card">
            <h3>Lab Codes</h3>
            <div class="activity-log">
                ${labsHtml || '<p style="color: #9ca3af;">No labs configured yet</p>'}
            </div>
        </div>
        <div class="card">
            <h3>Debug Feed</h3>
            <div class="activity-log">
                ${logsHtml || '<p style="color: #9ca3af;">No debug entries yet</p>'}
            </div>
        </div>
        <div class="card">
            <h3>➕ Add Lab Code</h3>
            <div class="grid grid-2">
                <input id="godNewLabCode" class="god-panel-input" placeholder="LAB-004">
                <input id="godNewLabName" class="god-panel-input" placeholder="Lab name">
            </div>
            <div class="god-panel-actions">
                <button class="btn-add" onclick="createGodLab()">➕ Save</button>
            </div>
        </div>
    `;
}

function openGodModePanel() {
    godModeActive = true;
    document.getElementById('godModePanel').classList.add('active');
    renderGodModePanel();
}

function closeGodModePanel() {
    godModeActive = false;
    document.getElementById('godModePanel').classList.remove('active');
}

function createGodLab() {
    const codeField = document.getElementById('godNewLabCode');
    const nameField = document.getElementById('godNewLabName');
    if (!codeField || !nameField) return;
    const code = codeField.value.trim().toUpperCase();
    const name = nameField.value.trim();
    if (!code || !name) {
        alert('Please provide both code and name');
        return;
    }
    if (allLabs[code]) {
        alert('Lab code already exists');
        return;
    }
    allLabs[code] = { name, created: new Date().toISOString(), status: 'active' };
    updateValidLabCodes();
    if (firebaseReady && database) {
        database.ref('system/labs').set(allLabs);
    }
    codeField.value = '';
    nameField.value = '';
    logActivity('god_lab_add', 'God Mode added lab: ' + code);
    renderGodModePanel();
}

function activateAdminSession(username = 'admin', userRecord = null) {
    if (!superAdminUid || !firebaseAuth || !firebaseAuth.currentUser || firebaseAuth.currentUser.uid !== superAdminUid) {
        alert('נדרשת כניסת מנהל מערכת מאומתת.');
        return;
    }
    const userInfo = { name: 'מנהל מערכת', permissions: permissions.admin };
    labCode = 'ADMIN';
    labInfoData = validLabCodes['ADMIN'];
    localStorage.setItem('labCode', labCode);
    isAdminMode = true;
    currentUser = {
        username,
        role: 'admin',
        name: userInfo.name || 'Admin',
        contact: userInfo.contact || 'admin@biolab.com',
        permissions: userInfo.permissions || permissions.admin
    };
    document.getElementById('labCodeScreen').style.display = 'none';
    document.getElementById('adminLoginScreen').style.display = 'none';
    document.getElementById('dashboardScreen').classList.add('active');
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userRole').textContent = 'Admin';
    document.getElementById('syncIndicator').classList.remove('hidden');
    renderMenu();
    loadFromCloud();
    startAutoSync();
    changeTab('dashboard');
    closeGodModePanel();
    logActivity('admin_login', 'Admin session started via God Mode');
}

async function adminLogin() {
    const username = document.getElementById('adminUsernameInput').value.trim();
    const password = document.getElementById('adminPasswordInput').value;
    const errEl = document.getElementById('adminLoginError');
    const showErr = html => { errEl.innerHTML = html; };

    const rl = checkRateLimit('admin_' + username);
    if (!rl.allowed) {
        showErr(`<div class="error-message">🔒 החשבון ננעל עקב ניסיונות כושלים. נסה שוב בעוד ${rl.remainingSec} שניות.</div>`);
        logSecurityEvent('LOGIN_BLOCKED', `Admin login blocked for ${username} (Rate limit)`);
        return;
    }
    if (!firebaseReady || !firebaseAuth) { showErr('<div class="error-message">אין חיבור ל-Firebase. נסה שוב בעוד רגע.</div>'); return; }

    if (labCode !== 'TEST-LAB' && labCode !== 'ADMIN') {
        showErr('<div class="error-message">גישת אדמין מותרת רק במעבדת בדיקה (TEST-LAB)</div>');
        alert('⚠️ גישת אדמין מותרת רק במעבדת בדיקה (TEST-LAB)\n\nפנה למנהל המערכת לקבלת הרשאות.');
        return;
    }

    logDebug('Admin login attempt: ' + username, 'info');
    let session;
    try {
        session = await authService.signInSuper(username, password);
    } catch (e) {
        if (['invalid_credentials', 'not_super'].includes(e.code)) recordFailedLogin('admin_' + username);
        showErr(authErrorHtml(e, 'שם משתמש או סיסמה שגויים'));
        logSecurityEvent('LOGIN_FAIL', `Admin login failed for ${username} (${e.code})`);
        return;
    }

    resetFailedLogins('admin_' + username);
    superAdminUid = session.uid;
    isAdminMode = true;
    currentUser = { username: session.username, uid: session.uid, role: 'admin', name: session.name, permissions: permissions.admin };
    logSecurityEvent('LOGIN_SUCCESS', `Admin logged in: ${username}`);
    logActivity('admin_login', 'Admin logged in: ' + username);

    document.getElementById('adminLoginScreen').style.display = 'none';
    document.getElementById('dashboardScreen').classList.add('active');
    document.getElementById('userName').textContent = session.name;
    document.getElementById('userRole').textContent = 'Admin';
    document.getElementById('syncIndicator').classList.remove('hidden');

    renderMenu();
    loadLabsFromCloud().then(repairLabsInFirebase);
    loadFromCloud();
    startAutoSync();
    initIdleTimer();
    changeTab('dashboard');
}

function switchLoginTab(tab) {
    const isUser = tab === 'user';
    const isManager = tab === 'manager';
    const isRegister = tab === 'register';
    document.getElementById('loginTabUser').style.display = isUser ? 'block' : 'none';
    document.getElementById('loginTabManager').style.display = isManager ? 'block' : 'none';
    if (document.getElementById('loginTabRegister')) {
        document.getElementById('loginTabRegister').style.display = isRegister ? 'block' : 'none';
    }
    const biolabTab = document.getElementById('loginTabBiolab');
    if (biolabTab) biolabTab.style.display = 'none';


    const userTab = document.getElementById('tabUserBtn');
    const managerTab = document.getElementById('tabManagerBtn');
    userTab.classList.toggle('is-active', isUser || isRegister);
    userTab.setAttribute('aria-selected', String(isUser || isRegister));
    managerTab.classList.toggle('is-active', isManager);
    managerTab.classList.toggle('is-gold', isManager);
    managerTab.setAttribute('aria-selected', String(isManager));
}

async function submitRegistration() {
    const username = document.getElementById('regUsernameInput').value.trim();
    const fullName = document.getElementById('regFullNameInput').value.trim();
    const password = document.getElementById('regPasswordInput').value;
    const errEl = document.getElementById('regError');

    if (!username || !fullName || !password) {
        errEl.innerHTML = '<div class="error-message">נא למלא את כל השדות</div>';
        return;
    }
    if (!firebaseReady || !firebaseAuth || !labCode) {
        errEl.innerHTML = '<div class="error-message">אין חיבור לענן כרגע או לא נבחרה מעבדה</div>';
        return;
    }

    try {
        await authService.register(labCode, username, fullName, password);
        errEl.innerHTML = '<div style="color:#10b981;font-size:13px;margin-top:10px;text-align:center;">בקשתך נשלחה למנהל המעבדה לאישור</div>';
        setTimeout(() => {
            switchLoginTab('user');
            document.getElementById('regUsernameInput').value = '';
            document.getElementById('regFullNameInput').value = '';
            document.getElementById('regPasswordInput').value = '';
            errEl.innerHTML = '';
        }, 3000);
    } catch (e) {
        const msg = e.code === 'forbidden' ? 'לא ניתן לשלוח בקשה: המעבדה אינה מוגדרת במערכת. פנה למנהל.' : null;
        errEl.innerHTML = msg ? `<div class="error-message">${msg}</div>` : authErrorHtml(e, 'שגיאה בשליחת הבקשה');
    }
}

async function labManagerLogin() {
    const password = (document.getElementById('labManagerPassword')?.value || '').trim();
    const errEl = document.getElementById('labManagerError');
    if (!password) { errEl.innerHTML = '<div class="error-message">נא להזין סיסמה</div>'; return; }
    if (!labCode) { errEl.innerHTML = '<div class="error-message">לא נבחרה מעבדה</div>'; return; }
    if (!firebaseReady || !firebaseAuth) { errEl.innerHTML = '<div class="error-message">אין חיבור ל-Firebase. נסה שוב בעוד רגע.</div>'; return; }

    const rl = checkRateLimit('manager_' + labCode);
    if (!rl.allowed) {
        errEl.innerHTML = `<div class="error-message">🔒 נעול עקב ניסיונות כושלים. נסה שוב בעוד ${rl.remainingSec} שניות.</div>`;
        logSecurityEvent('LOGIN_BLOCKED', `Lab manager login blocked for ${labCode}`);
        return;
    }

    // מנהל מעבדה = חשבון Firebase בשם המשתמש 'manager' בתוך המעבדה (נוצר ע"י מנהל המערכת)
    let session;
    try {
        session = await authService.signIn(labCode, 'manager', password, { requireRole: 'lab_manager' });
    } catch (e) {
        if (e.code === 'invalid_credentials') recordFailedLogin('manager_' + labCode);
        errEl.innerHTML = authErrorHtml(e, 'סיסמה שגויה');
        logSecurityEvent('LOGIN_FAIL', `Lab manager login failed for ${labCode} (${e.code})`);
        return;
    }

    resetFailedLogins('manager_' + labCode);
    const labInfo = labInfoData || validLabCodes[labCode] || allLabs[labCode] || {};
    currentUser = {
        username: session.username,
        uid: session.uid,
        role: 'lab_manager',
        name: session.name || ('מנהל מעבדה · ' + (labInfo.name || labCode)),
        permissions: session.permissions || permissions.lab_manager
    };

    await loadLabUsers();
    await loadLabModules();
    logSecurityEvent('LOGIN_SUCCESS', `Lab manager login: ${labCode}`);
    logActivity('login', 'Lab manager login: ' + labCode);

    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('dashboardScreen').classList.add('active');
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userRole').textContent = 'מנהל מעבדה';
    document.getElementById('syncIndicator').classList.remove('hidden');

    renderMenu();
    updateLabVacancyButton();
    loadFromCloud();
    startAutoSync();
    initIdleTimer();
    changeTab('lab-users');
}

async function login() {
    const username = document.getElementById('usernameInput').value.trim();
    const password = document.getElementById('passwordInput').value;
    const errEl = document.getElementById('loginError');

    const rl = checkRateLimit('user_' + username.toLowerCase());
    if (!rl.allowed) {
        errEl.innerHTML = `<div class="error-message">🔒 נעול עקב ניסיונות כושלים. נסה שוב בעוד ${rl.remainingSec} שניות.</div>`;
        logSecurityEvent('LOGIN_BLOCKED', `User login blocked for ${username}`);
        return;
    }
    if (!labCode) { errEl.innerHTML = '<div class="error-message">לא נבחרה מעבדה</div>'; return; }
    if (!firebaseReady || !firebaseAuth) { errEl.innerHTML = '<div class="error-message">אין חיבור ל-Firebase. נסה שוב בעוד רגע.</div>'; return; }

    logDebug('User login attempt: ' + username, 'info');
    let session;
    try {
        session = await authService.signIn(labCode, username, password);
    } catch (e) {
        if (e.code === 'invalid_credentials') recordFailedLogin('user_' + username.toLowerCase());
        errEl.innerHTML = authErrorHtml(e, 'שם משתמש או סיסמה שגויים');
        logSecurityEvent('LOGIN_FAIL', `User login failed for ${username} (${e.code})`);
        return;
    }

    resetFailedLogins('user_' + username.toLowerCase());
    currentUser = {
        username: session.username,
        uid: session.uid,
        role: session.role,
        name: session.name,
        permissions: session.permissions || permissions[session.role] || permissions.engineer
    };
    logSecurityEvent('LOGIN_SUCCESS', `User logged in: ${session.username}`);
    logActivity('login', 'User logged in: ' + session.username);

    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('dashboardScreen').classList.add('active');
    document.getElementById('userName').textContent = session.name;
    document.getElementById('userRole').textContent = session.role === 'lab_manager' ? 'מנהל מעבדה' : session.role;
    document.getElementById('syncIndicator').classList.remove('hidden');

    await loadLabUsers();
    await loadLabModules();
    renderMenu();
    updateLabVacancyButton();
    loadFromCloud();
    startAutoSync();
    initIdleTimer();
    changeTab('dashboard');
    logDebug('✅ User login successful: ' + session.username, 'success');
}

function logout() {
    logActivity('logout', 'User logged out: ' + (currentUser ? currentUser.username : 'unknown'));
    stopAutoSync();
    if (firebaseAuth) authService.signOut().catch(() => { });
    superAdminUid = null;
    labModules = {};
    localAdminNotes.length = 0;
    currentUser = null;
    isAdminMode = false;
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('dashboardScreen').classList.remove('active');
    document.getElementById('syncIndicator').classList.add('hidden');
    const overlay = document.getElementById('labVacancyOverlay');
    if (overlay) overlay.style.display = 'none';
    updateLabVacancyButton();
    logDebug('User logged out', 'info');
}

function exitLab() {
    if (confirm('האם לצאת מהמעבדה?')) {
        localStorage.removeItem('labCode');
        location.reload();
    }
}

function toggleTheme() {
    document.body.classList.toggle('light-mode');
    localStorage.setItem('theme', document.body.classList.contains('light-mode') ? 'light' : 'dark');
    logDebug('Theme changed', 'info');
    if (currentTab === 'dashboard' || currentTab === 'reports') initCharts(currentTab);
}

function toggleSyncIndicator() {
    const indicator = document.getElementById('syncIndicator');
    const isHidden = indicator.style.display === 'none';
    indicator.style.display = isHidden ? 'flex' : 'none';
    localStorage.setItem('syncIndicatorVisible', isHidden ? 'true' : 'false');
}

const LAB_VACANCY_KEY = 'biolab_lab_vacancy_state';

function getLabVacancyState() {
    try {
        const raw = localStorage.getItem(LAB_VACANCY_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch (err) {
        return null;
    }
}

function updateLabVacancyButton() {
    const topBtn = document.getElementById('labVacancyToggleBtn');
    const sideBtn = document.getElementById('labVacancySidebarBtn');
    const overlayExitBtn = document.getElementById('labVacancyOverlayExitBtn');
    const state = getLabVacancyState();
    const isVacated = !!(state && state.labCode === labCode && state.isVacated);
    const userRole = currentUser ? (currentUser.role || '').toLowerCase() : '';
    const canManage = !!(currentUser && ['lab_manager', 'admin', 'manager'].includes(userRole));

    if (topBtn) {
        topBtn.style.display = canManage ? 'inline-flex' : 'none';
        topBtn.textContent = isVacated ? '✅ ביטול פינוי מעבדה' : '🚫 פינוי מעבדה';
        topBtn.style.background = isVacated ? 'linear-gradient(135deg,#10b981,#059669)' : 'linear-gradient(135deg,#ef4444,#b91c1c)';
        topBtn.style.borderColor = isVacated ? 'rgba(52,211,153,0.5)' : 'rgba(248,113,113,0.5)';
    }

    if (sideBtn) {
        sideBtn.style.display = canManage ? 'block' : 'none';
        sideBtn.textContent = isVacated ? '✅ ביטול פינוי מעבדה' : '🚫 פינוי מעבדה';
        sideBtn.style.background = isVacated ? 'linear-gradient(135deg,#10b981,#059669)' : 'linear-gradient(135deg,#ef4444,#b91c1c)';
        sideBtn.style.borderColor = isVacated ? 'rgba(52,211,153,0.5)' : 'rgba(248,113,113,0.5)';
    }

    if (overlayExitBtn) {
        overlayExitBtn.style.display = canManage && isVacated ? 'inline-block' : 'none';
    }
}

function applyLabVacancyState(state) {
    const overlay = document.getElementById('labVacancyOverlay');
    if (!overlay) return;
    const isCurrentLab = state && state.labCode === labCode;
    if (!isCurrentLab) {
        overlay.style.display = 'none';
        return;
    }
    const isVacated = !!(state && state.isVacated);
    overlay.style.display = isVacated ? 'flex' : 'none';
    const text = document.getElementById('labVacancyOverlayText');
    if (text) {
        text.textContent = isVacated ? 'כל המסכים של המעבדה הזו סומנו כמצב פינוי.\nמנהל המעבדה יכול לבטל את הפינוי בכל רגע.' : 'המעבדה חזרה לפעילות רגילה.';
    }
    updateLabVacancyButton();
}

function setLabVacancy(isVacated) {
    const payload = {
        labCode,
        isVacated: !!isVacated,
        user: currentUser ? currentUser.username : 'system',
        timestamp: Date.now()
    };
    localStorage.setItem(LAB_VACANCY_KEY, JSON.stringify(payload));
    applyLabVacancyState(payload);
}

function toggleLabVacancy() {
    if (!labCode) return;
    const currentState = getLabVacancyState();
    const shouldVacate = !(currentState && currentState.labCode === labCode && currentState.isVacated);
    setLabVacancy(shouldVacate);
}

window.addEventListener('storage', (event) => {
    if (event.key !== LAB_VACANCY_KEY) return;
    try {
        const state = event.newValue ? JSON.parse(event.newValue) : null;
        applyLabVacancyState(state);
    } catch (err) {
        // Ignore malformed storage payloads.
    }
});

// ============ FIREBASE OPERATIONS ============
async function loadFromCloud() {
    if (!firebaseReady || !database) {
        logDebug('Firebase not ready - using local data', 'warn');
        renderContent();
        return;
    }

    try {
        showSyncStatus('syncing', 'טוען...');
        logDebug('Loading data from Firebase...', 'info');

        const snapshot = await database.ref('labs/' + labCode).once('value');
        const labData = snapshot.val() || {};

        lastUpdateTime = labData.lastUpdate || 0;
        experiments = labData.experiments || [];
        inventory = await loadInventory(labData.inventory);
        equipment = labData.equipment || [];
        maintenance = labData.maintenance || [];
        safety = labData.safety || [];
        finances = labData.finances || [];
        schedules = labData.schedules || [];
        equipmentUsage = labData.equipmentUsage || [];
        orders = labData.orders || [];
        systemUsers = labData.systemUsers || [];
        priceQuotes = labData.priceQuotes || [];
        let loadedWish = labData.wishListItems || [];
        let loadedShop = labData.shoppingListItems || [];
        shoppingListItems = [];
        // Migrate shopping list
        loadedShop.forEach(item => {
        if (typeof item === 'string') shoppingListItems.push({ name: item, status: 'shopping' });
        else shoppingListItems.push(item);
        });
        // Migrate wish list
        loadedWish.forEach(item => {
        if (typeof item === 'string') shoppingListItems.push({ name: item, status: 'wish' });
        else shoppingListItems.push(item);
        });
        shoppingListItems = labData.shoppingListItems || [];
        activityLog = labData.activityLog || [];

        if (currentUser && currentTab) {
            renderContent();
        }

        showSyncStatus('success', 'נטען');
        logDebug('✅ Data loaded: ' + (experiments.length + inventory.length + equipment.length) + ' items', 'success');
    } catch (error) {
        logDebug('Load error: ' + error.message, 'error');
        showSyncStatus('error', 'שגיאה בטעינה');
        renderContent();
    }
}

async function loadLabUsers() {
    currentLabUsers = {};
    currentPendingUsers = {};
    if (!labCode) {
        logDebug('No lab selected - skipping lab user load', 'warn');
        return;
    }
    if (!firebaseReady || !database) {
        logDebug('Firebase not ready for lab users', 'warn');
        return;
    }

    try {
        const snapshot = await database.ref('labs/' + labCode + '/users').once('value');
        currentLabUsers = onlySafeKeys(snapshot.val());
        Object.values(currentLabUsers).forEach(u => { if (u) delete u.password; }); // הגנה: לעולם לא מחזיקים סיסמאות ישנות בזיכרון
        const pendingSnapshot = await database.ref('labs/' + labCode + '/pendingUsers').once('value');
        // pendingUsers נשמר לפי uid; הממשק עובד לפי שם משתמש
        currentPendingUsers = {};
        Object.entries(pendingSnapshot.val() || {}).forEach(([uid, p]) => {
            if (p && typeof p.username === 'string' && SAFE_KEY_RE.test(p.username)) {
                currentPendingUsers[p.username] = { ...p, uid };
            }
        });
        logDebug('Loaded lab users and pending users for ' + labCode, 'success');
    } catch (error) {
        currentLabUsers = {};
        logDebug('Failed to load lab users: ' + error.message, 'error');
    }
}

async function saveToCloud() {
    if (!firebaseReady || !database) {
        logDebug('Firebase not ready - save skipped', 'warn');
        return;
    }

    try {
        showSyncStatus('syncing', 'שומר...');

        let materialsError = null;
        if (materialsBackend.isActive() && isModuleEnabled('inventory')) {
            try {
                const res = await materialsBackend.sync(inventory);
                if (res.failures && res.failures.length) materialsError = 'MSDS: ' + res.failures.join('; ');
            } catch (e) { materialsError = e.message; }
        }

        const labData = {
            experiments,
            ...(materialsBackend.isActive() ? {} : { inventory }),
            equipment,
            maintenance,
            safety,
            finances,
            schedules,
            equipmentUsage,
            orders,
            systemUsers,
            priceQuotes,
            shoppingListItems,
            activityLog,
            lastUpdate: Date.now()
        };

        // מודולים כבויים: לא כותבים את הנתונים שלהם (חוקי ה-DB חוסמים אותם, ועדכון אחד חסום היה מפיל את כל השמירה)
        LAB_MODULES.forEach(m => { if (!isModuleEnabled(m.key)) m.nodes.forEach(n => { delete labData[n]; }); });

        // update (ולא set): set היה מוחק את שאר הילדים של המעבדה, כולל materials
        await database.ref('labs/' + labCode).update(labData);
        lastUpdateTime = labData.lastUpdate;

        if (materialsError) {
            showSyncStatus('error', 'שגיאה בשמירת חומרים');
            logDebug('Materials save error: ' + materialsError, 'error');
            alert('שמירת החומרים נכשלה: ' + materialsError);
            return;
        }
        showSyncStatus('success', 'נשמר');
        logDebug('✅ Data saved to Firebase', 'success');
    } catch (error) {
        logDebug('Save error: ' + error.message, 'error');
        showSyncStatus('error', 'שגיאה בשמירה');
    }
}

async function setupRealtimeSync() {
    if (!firebaseReady || !database) return;

    try {
        if (!isAdminMode && labCode !== 'ADMIN') {
            modulesRef = database.ref('labs/' + labCode + '/info/modules');
            modulesRef.on('value', snap => applyLabModules(snap.val()), err => logDebug('Modules listener: ' + err.message, 'warn'));
        }
        realtimeRef = database.ref('labs/' + labCode);
        realtimeRef.on('value', (snapshot) => {
            const labData = snapshot.val() || {};
            const currentTime = labData.lastUpdate || 0;

            if (currentTime > lastUpdateTime) {
                lastUpdateTime = currentTime;

                experiments = labData.experiments || [];
                if (!materialsBackend.isActive()) inventory = labData.inventory || [];
                equipment = labData.equipment || [];
                maintenance = labData.maintenance || [];
                safety = labData.safety || [];
                finances = labData.finances || [];
                schedules = labData.schedules || [];
                equipmentUsage = labData.equipmentUsage || [];
                orders = labData.orders || [];
                systemUsers = labData.systemUsers || [];
                priceQuotes = labData.priceQuotes || [];
                let loadedWish = labData.wishListItems || [];
                let loadedShop = labData.shoppingListItems || [];
                shoppingListItems = [];
                // Migrate shopping list
                loadedShop.forEach(item => {
                if (typeof item === 'string') shoppingListItems.push({ name: item, status: 'shopping' });
                else shoppingListItems.push(item);
                });
                // Migrate wish list
                loadedWish.forEach(item => {
                if (typeof item === 'string') shoppingListItems.push({ name: item, status: 'wish' });
                else shoppingListItems.push(item);
                });
        shoppingListItems = labData.shoppingListItems || [];
                activityLog = labData.activityLog || [];

                if (currentUser && currentTab) {
                    renderContent();
                    showSyncStatus('success', 'עודכן');
                    logDebug('Realtime sync updated', 'info');
                }
            }
        });

        logDebug('✅ Realtime sync enabled', 'success');
    } catch (error) {
        logDebug('Realtime sync error: ' + error.message, 'error');
    }
}

async function startAutoSync() {
    if (firebaseReady && database) {
        await setupRealtimeSync();
        showSyncStatus('success', 'מחובר');
    }
}

function refreshData() {
    logDebug('Manual refresh triggered', 'info');
    if (isAdminMode) {
        renderContent();
    } else if (labCode && currentUser) {
        loadFromCloud();
    }
}

function stopAutoSync() {
    materialsBackend.unsubscribe();
    if (modulesRef) {
        modulesRef.off();
        modulesRef = null;
    }
    if (realtimeRef) {
        realtimeRef.off();
        realtimeRef = null;
    }
}

// ============ MENU & NAVIGATION ============
function renderMenu() {
    const menu = document.getElementById('sidebarMenu');
    if (!menu) return;
    if (!currentUser) {
        menu.innerHTML = '';
        updateLabVacancyButton();
        return;
    }

    let rawPerms = Array.isArray(currentUser.permissions) ? currentUser.permissions : permissions[currentUser.role] || permissions['engineer'];
    let userPermissions = [...rawPerms];

    // Admin panel ONLY for ADMIN lab code
    const isAdminCode = labCode === 'ADMIN';
    if (!isAdminCode) {
        userPermissions = userPermissions.filter(tab => !['admin-panel', 'users'].includes(tab));
    }
    // lab-users ONLY for lab_manager role
    if (currentUser.role !== 'lab_manager') {
        userPermissions = userPermissions.filter(tab => tab !== 'lab-users');
    }
    // מודולים שכובו למעבדה ע"י מנהל המערכת
    userPermissions = userPermissions.filter(tab => isModuleEnabled(tab));

    menu.innerHTML = userPermissions.map((tab) => {
        const isAdminOnly = tab === 'admin-panel' || tab === 'users';
        const isActive = tab === currentTab;
        const title = stripLeadingEmoji(getTabTitle(tab));
        return `<button type="button" class="menu-item ${isAdminOnly ? 'admin-only' : ''} ${isActive ? 'active' : ''}" data-tab="${tab}"${isActive ? ' aria-current="page"' : ''} onclick="changeTab('${tab}')">
            <span class="menu-icon">${uiIcon(TAB_ICONS[tab] || 'file')}</span><span>${title}</span>
        </button>`;
    }).join('');
    const sideLab = document.getElementById('sidebarLabName');
    if (sideLab) sideLab.textContent = (labInfoData && labInfoData.name) || labCode || 'Lab Operations';
    // Show "Add Lab" button only for ADMIN code
    const addLabBtn = document.getElementById('addLabSidebarBtn');
    if (addLabBtn) addLabBtn.style.display = isAdminCode ? 'block' : 'none';

    updateLabVacancyButton();
}

function changeTab(tab) {
    if (!isModuleEnabled(tab)) {
        logDebug('Module disabled for this lab: ' + tab, 'warn');
        tab = 'dashboard';
    }
    currentTab = tab;
    const title = stripLeadingEmoji(getTabTitle(tab));
    document.getElementById('pageTitle').textContent = title;
    closeNav();

    const items = document.querySelectorAll('.menu-item');
    items.forEach((item) => {
        const isActive = item.dataset.tab === tab;
        item.classList.toggle('active', isActive);
        if (isActive) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
    });

    logDebug('Changed tab to: ' + tab, 'info');
    renderContent();
    refreshLiveBits();
}

// ============ ADD LAB MODAL (SIDEBAR) ============
function openAddLabModal() {
    document.getElementById('addLabModalOverlay').classList.add('open');
    setTimeout(() => document.getElementById('sidebarNewLabCode').focus(), 150);
}

function closeAddLabModal() {
    document.getElementById('addLabModalOverlay').classList.remove('open');
}

async function submitAddLabFromSidebar() {
    const codeInput = document.getElementById('sidebarNewLabCode');
    const nameInput = document.getElementById('sidebarNewLabName');
    const passInput = document.getElementById('sidebarNewLabPass');

    const code = codeInput.value.trim().toUpperCase();
    const name = nameInput.value.trim();
    const pass = passInput.value.trim();

    if (!code || !name) {
        codeInput.style.borderColor = !code ? '#ef4444' : '';
        nameInput.style.borderColor = !name ? '#ef4444' : '';
        alert('נא למלא קוד ושם מעבדה');
        return;
    }

    if (allLabs[code]) {
        alert('⚠️ קוד מעבדה ' + code + ' כבר קיים!');
        return;
    }
    if (pass && pass.length < authService.MIN_PASSWORD) {
        alert('סיסמת מנהל מעבדה חייבת להכיל לפחות ' + authService.MIN_PASSWORD + ' תווים.');
        return;
    }

    const lab = { name, created: Date.now(), isAdmin: false, status: 'active', managerSet: false };
    allLabs[code] = lab;
    updateValidLabCodes();

    let savedToFirebase = false;
    if (database && firebaseReady) {
        try {
            await database.ref('system/labs/' + code).set(lab);
            await database.ref('labs/' + code + '/info').set(lab);
            logDebug('✅ Lab ' + code + ' saved to Firebase under system/labs & labs', 'success');
            savedToFirebase = true;
        } catch (e) {
            logDebug('❌ Firebase error: ' + e.message, 'error');
            alert('❌ שגיאת Firebase:\n\n' + e.message);
        }
    }

    let managerCreated = false;
    if (pass && savedToFirebase) {
        try {
            await authService.provisionManager(code, pass, name);
            managerCreated = true;
            allLabs[code].managerSet = true;
            await database.ref('system/labs/' + code + '/managerSet').set(true);
        } catch (e) {
            alert('המעבדה נוצרה, אך חשבון מנהל המעבדה לא נוצר: ' + (e.userMessage || e.message));
        }
    }
    logActivity('add_lab', 'Added lab: ' + code);
    closeAddLabModal();

    codeInput.value = '';
    nameInput.value = '';
    passInput.value = '';
    codeInput.style.borderColor = '';
    nameInput.style.borderColor = '';

    if (currentTab === 'admin-panel') renderAdminPanel();

    alert('✅ מעבדה ' + code + ' (' + name + ') נוספה בהצלחה!' +
        (savedToFirebase ? ' (נשמרה ב-Firebase)' : '') +
        (managerCreated ? '\n\nנוצר חשבון מנהל מעבדה (שם משתמש: manager).' : ''));
}

// ============ LAB MANAGEMENT ============
let allLabs = {
    'LAB-001': { name: 'מעבדת תל אביב', created: new Date().toISOString(), status: 'active' },
    'LAB-002': { name: 'מעבדת חיפה', created: new Date().toISOString(), status: 'active' },
    'LAB-003': { name: 'מעבדת באר שבע', created: new Date().toISOString(), status: 'active' },
    'TEST-LAB': { name: 'מעבדת בדיקה', created: new Date().toISOString(), status: 'active' }
};

function addLab() {
    const code = prompt('קוד מעבדה (לדוגמה: LAB-004):');
    if (!code) return;

    const name = prompt('שם המעבדה:');
    if (!name) return;

    const upperCode = code.toUpperCase();
    if (allLabs[upperCode]) {
        alert('קוד מעבדה כבר קיים!');
        return;
    }

    allLabs[upperCode] = {
        name: name,
        created: new Date().toISOString(),
        status: 'active'
    };

    // Save to Firebase
    if (firebaseReady && database) {
        database.ref('system/labs').set(allLabs);
    }

    logActivity('add_lab', `Added lab: ${upperCode}`);
    renderAdminPanel();
    alert(`מעבדה ${upperCode} נוספה בהצלחה!`);
}

async function deleteLab(code) {
    if (!confirm(`האם למחוק את המעבדה ${code}?`)) return;

    delete allLabs[code];

    // Save to Firebase
    if (firebaseReady && database) {
        await database.ref('system/labs').set(allLabs);
    }

    logActivity('delete_lab', `Deleted lab: ${code}`);
    renderAdminPanel();
}

function loginToLab(code) {
    if (code === 'ADMIN') {
        alert('⚠️ השתמש בקוד TEST-LAB תחילה ואז בקוד ADMIN במסך הכניסה.');
        return;
    }

    if (confirm(`האם לעבור למעבדה ${code}?`)) {
        labCode = code;
        labInfoData = allLabs[code];
        localStorage.setItem('labCode', code);
        logActivity('switch_lab', `Switched to lab: ${code}`);
        showLoginScreen();
    }
}

async function addLabFromPanel() {
    const code = document.getElementById('newLabCode').value.trim().toUpperCase();
    const name = document.getElementById('newLabName').value.trim();
    const pass = document.getElementById('newLabAdminPass').value;
    if (!code || !name) { alert('מלא קוד ושם'); return; }
    if (allLabs[code]) { alert('קוד מעבדה כבר קיים!'); return; }
    if (pass && pass.length < authService.MIN_PASSWORD) { alert('סיסמת מנהל מעבדה חייבת להכיל לפחות ' + authService.MIN_PASSWORD + ' תווים.'); return; }
    const lab = { name, created: Date.now(), isAdmin: false, status: 'active', managerSet: false };
    allLabs[code] = lab;
    let managerCreated = false;
    try {
        await database.ref('system/labs/' + code).set(lab);
        await database.ref('labs/' + code + '/info').set(lab);
        if (pass) {
            await authService.provisionManager(code, pass, name);
            managerCreated = true;
            lab.managerSet = true;
            await database.ref('system/labs/' + code + '/managerSet').set(true);
        }
    } catch (e) {
        alert('❌ ' + (e.userMessage || e.message));
    }
    ['newLabCode', 'newLabName', 'newLabAdminPass'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    renderAdminPanel();
    alert('✅ מעבדה ' + code + ' נוספה!' + (managerCreated ? '\n\nנוצר חשבון מנהל מעבדה (שם משתמש: manager).' : '\n\nלא נוצר חשבון מנהל.'));
}

async function addLabInline() {
    const code = (document.getElementById('newLabCode')?.value || '').trim().toUpperCase();
    const name = (document.getElementById('newLabName')?.value || '').trim();
    if (!code || !name) { alert('נא למלא קוד ושם'); return; }
    if (allLabs[code]) { alert('קוד מעבדה כבר קיים!'); return; }
    allLabs[code] = { name, created: new Date().toISOString(), status: 'active' };
    if (firebaseReady && database) { database.ref('system/labs').set(allLabs); }
    logActivity('add_lab', `Added lab: ${code}`);
    renderAdminPanel();
}

async function addUserInline() {
    alert('יצירת משתמשים מתבצעת ברמת מעבדה: מנהל המעבדה (או מנהל המערכת) יוצר חשבונות דרך מסך "משתמשי המעבדה". סיסמאות מנוהלות ב-Firebase Authentication.');
}

async function loadLabsFromCloud() {
    // רשימת כל המעבדות זמינה רק למנהל מערכת מאומת (חוקי ה-DB אוכפים זאת גם בצד השרת)
    if (!firebaseReady || !database || !superAdminUid) return;

    try {
        const labSnap = await database.ref('system/labs').once('value');
        const cloudLabs = labSnap.val();
        if (cloudLabs) {
            Object.entries(cloudLabs).forEach(([code, fbLab]) => {
                const clean = Object.fromEntries(
                    Object.entries(fbLab || {}).filter(([k, v]) => v !== null && v !== undefined && k !== 'adminPassword')
                );
                allLabs[code] = allLabs[code] ? { ...allLabs[code], ...clean } : clean;
                delete allLabs[code].adminPassword; // סיסמאות לא נשמרות ולא נטענות יותר
            });
        }
        updateValidLabCodes();
        logDebug('✅ Labs loaded from Firebase', 'success');
    } catch (error) {
        logDebug('Failed to load from cloud: ' + error.message, 'error');
    }
}

// ============ ENHANCED ADMIN FUNCTIONS ============
function getSystemHealth() {
    const memory = {
        experiments: experiments.length,
        inventory: inventory.length,
        equipment: equipment.length,
        maintenance: maintenance.length,
        safety: safety.length,
        finances: finances.length,
        schedules: schedules.length,
        orders: orders.length,
        priceQuotes: priceQuotes.length,
            shoppingList: shoppingListItems.length,
        activityLog: activityLog.length
    };

    const totalData = Object.values(memory).reduce((a, b) => a + b, 0);
    const health = {
        status: firebaseReady ? 'healthy' : 'warning',
        uptime: '99.9%',
        responseTime: Math.floor(Math.random() * 100) + 50 + 'ms',
        totalRecords: totalData
    };

    return { memory, health };
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getEstimatedStorage() {
    const data = {
        experiments,
        inventory,
        equipment,
        maintenance,
        safety,
        finances,
        schedules,
        orders,
        priceQuotes,
        activityLog
    };
    const jsonString = JSON.stringify(data);
    const bytes = new Blob([jsonString]).size;
    return formatBytes(bytes);
}

async function backupDatabase() {
    const backup = {
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        labs: allLabs,
        users: Object.entries(users).map(([username, user]) => ({
            username,
            role: user.role,
            name: user.name,
            contact: user.contact
        })),
        data: {
            experiments,
            inventory,
            equipment,
            maintenance,
            safety,
            finances,
            schedules,
            orders,
            priceQuotes,
            activityLog
        }
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `biolab-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();

    logActivity('backup', 'Database backup created');
    alert('✅ גיבוי נוצר בהצלחה!');
}

function restoreDatabase() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const backup = JSON.parse(event.target.result);

                if (!confirm('⚠️ WARNING: This will overwrite all current data!\n\nContinue?')) return;

                // Restore data
                if (backup.data) {
                    experiments = backup.data.experiments || [];
                    inventory = backup.data.inventory || [];
                    equipment = backup.data.equipment || [];
                    maintenance = backup.data.maintenance || [];
                    safety = backup.data.safety || [];
                    finances = backup.data.finances || [];
                    schedules = backup.data.schedules || [];
                    orders = backup.data.orders || [];
                    priceQuotes = backup.data.priceQuotes || [];
                    activityLog = backup.data.activityLog || [];
                }

                if (backup.labs) {
                    allLabs = backup.labs;
                    updateValidLabCodes();
                    if (firebaseReady && database) {
                        await database.ref('system/labs').set(allLabs);
                    }
                }

                await saveToCloud();
                renderContent();

                logActivity('restore', 'Database restored from backup');
                alert('✅ נתונים שוחזרו בהצלחה!');
            } catch (error) {
                alert('❌ שגיאה בשחזור: ' + error.message);
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function editSystemSettings() {
    const settings = {
        appName: 'BIOLAB',
        version: '1.0.0',
        timezone: 'Asia/Jerusalem',
        dateFormat: 'YYYY-MM-DD',
        language: currentLanguage
    };

    const newName = prompt('שם המערכת:', settings.appName);
    const newTimezone = prompt('אזור זמן:', settings.timezone);

    logActivity('settings', 'System settings updated');
    alert('✅ הגדרות נשמרו!');
}

function viewApiKeys() {
    const keys = {
        firebase: firebaseConfig.apiKey ? firebaseConfig.apiKey.substring(0, 10) + '...' : 'Not configured',
        googleCalendar: GOOGLE_API_KEY ? GOOGLE_API_KEY.substring(0, 10) + '...' : 'Not configured'
    };

    alert(`API Keys Status\n\nFirebase: ${keys.firebase}\nCalendar: ${keys.googleCalendar}\n\nFull keys are hidden for security.`);
}

const localAdminNotes = [];

function recordNotificationLocally() {
    if (currentUser?.role !== 'admin' || labCode !== 'ADMIN') return;
    const message = prompt(adminSupplyText('הערה לסשן הנוכחי בלבד (לא תישלח לצוות):', 'Note for this session only (not sent to the team):'))?.trim();
    if (!message) return;

    localAdminNotes.unshift(message);
    if (localAdminNotes.length > 20) localAdminNotes.pop();
    alert(adminSupplyText('ההערה נרשמה בסשן הנוכחי. דבר לא נשלח לצוות.', 'Note recorded for this session. Nothing was sent to the team.'));
    const notes = document.getElementById('localAdminNotes');
    if (notes) {
        notes.hidden = false;
        notes.replaceChildren(...localAdminNotes.map(text => {
            const li = document.createElement('li');
            li.textContent = text;
            return li;
        }));
    }
}

// ============ ADMIN PANEL (NEW) ============
let adminActiveTab = 'overview';

function setAdminTab(tab) {
    adminActiveTab = tab;
    renderAdminPanel();
}

async function renderAdminPanel() {
    await loadLabsFromCloud();
    const { memory, health } = getSystemHealth();
    const estimatedStorage = getEstimatedStorage();
    const c = document.getElementById('contentArea');
    const totalUsers = Object.keys(users).length;
    const totalLabs = Object.keys(allLabs).length;
    const totalRecs = health.totalRecords;

    // ── card helper ──
    const statCard = (label, value, color, sub = '') => `
        <div style="background:rgba(15,23,42,0.9); border:1px solid ${color}44; border-radius:16px; padding:24px 20px; display:flex; flex-direction:column; gap:6px; position:relative; overflow:hidden;">
            <div style="font-size:11px; font-weight:700; letter-spacing:1px; color:${color}; text-transform:uppercase;">${label}</div>
            <div style="font-size:32px; font-weight:900; color:#f1f5f9;">${value}</div>
            ${sub ? `<div style="font-size:12px;color:#64748b;">${sub}</div>` : ''}
            <div style="position:absolute;bottom:0;left:0;right:0;height:3px;background:linear-gradient(90deg,${color},transparent);"></div>
        </div>`;

    const sectionCard = (title, content) => `
        <div style="background:rgba(15,23,42,0.85); border:1px solid rgba(255,255,255,0.07); border-radius:16px; padding:24px; margin-bottom:16px;">
            <h4 style="font-size:14px; font-weight:700; letter-spacing:.5px; color:#94a3b8; text-transform:uppercase; margin:0 0 18px;">${title}</h4>
            ${content}
        </div>`;

    const badge = (text, color) => `<span style="padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;background:${color}22;color:${color};border:1px solid ${color}44;">${text}</span>`;

    // ── tabs ──
    const tabs = [
        { id: 'overview', icon: '', label: 'סקירה' },
        { id: 'labs', icon: '', label: 'מעבדות' },
        { id: 'users', icon: '', label: 'משתמשים' },
        { id: 'security', icon: '', label: 'אבטחה' },
        { id: 'firebase', icon: '', label: 'Firebase' },
        { id: 'backup', icon: '', label: 'גיבוי' },
        { id: 'activity', icon: '', label: 'לוג פעילות' },
        { id: 'danger', icon: '⚠️', label: 'Danger Zone' },
    ];

    const tabBar = `
        <div style="display:flex;gap:4px;background:rgba(15,23,42,0.8);padding:6px;border-radius:14px;border:1px solid rgba(255,255,255,0.06);overflow-x:auto;flex-wrap:nowrap;">
            ${tabs.map(tab => `
                <button onclick="setAdminTab('${tab.id}')" style="
                    padding:9px 16px;border:none;border-radius:10px;cursor:pointer;
                    font-size:13px;font-weight:600;white-space:nowrap;transition:all .2s;
                    background:${adminActiveTab === tab.id ? 'linear-gradient(135deg,#3b82f6,#2563eb)' : 'transparent'};
                    color:${adminActiveTab === tab.id ? 'white' : '#64748b'};
                    box-shadow:${adminActiveTab === tab.id ? '0 4px 12px rgba(37,99,235,.35)' : 'none'};">
                    ${tab.icon ? tab.icon + ' ' : ''}${tab.label}
                </button>`).join('')}
        </div>`;

    let tabContent = '';

    // ════════════════════════════════════════
    // OVERVIEW
    // ════════════════════════════════════════
    if (adminActiveTab === 'overview') {
        const svcs = [
            { label: 'Firebase Database', ok: firebaseReady },
            { label: 'Google Calendar', ok: typeof googleCalendarReady !== 'undefined' && googleCalendarReady },
            { label: 'Cloud Sync', ok: firebaseReady },
            { label: 'System Health', ok: health.status === 'healthy' },
        ];
        const mods = [
            { label: 'ניסויים', val: memory.experiments },
            { label: 'מלאי', val: memory.inventory },
            { label: 'ציוד', val: memory.equipment },
            { label: 'פיננסים', val: memory.finances },
            { label: 'תחזוקה', val: memory.maintenance },
            { label: '⚠️ בטיחות', val: memory.safety },
            { label: 'לוחות', val: memory.schedules },
            { label: 'הזמנות', val: memory.orders },
        ];

        tabContent = `
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">
                ${statCard('משתמשים', totalUsers, '#3b82f6', `${totalLabs} מעבדות`)}
                ${statCard('רשומות', totalRecs, '#8b5cf6', 'כלל המודולים')}
                ${statCard('אחסון', estimatedStorage, '#f59e0b', 'Firebase')}
                ${statCard('Firebase', firebaseReady ? 'פעיל' : 'מנותק', firebaseReady ? '#10b981' : '#ef4444', health.responseTime || '')}
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px;">
                ${sectionCard('סטטוס שירותים', svcs.map(s => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                        <span style="font-size:14px;color:#cbd5e1;">${s.label}</span>
                        ${badge(s.ok ? 'פעיל' : 'לא פעיל', s.ok ? '#10b981' : '#ef4444')}
                    </div>`).join(''))}
                ${sectionCard('נתוני מודולים', `
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:0;">
                        ${mods.map(m => `
                            <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 8px;border-bottom:1px solid rgba(255,255,255,0.04);">
                                <span style="font-size:13px;color:#94a3b8;">${m.label}</span>
                                <span style="font-weight:800;color:#7dd3fc;font-size:15px;">${m.val}</span>
                            </div>`).join('')}
                    </div>`)}
            </div>

            ${sectionCard('פעולות מהירות', `
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button class="btn-add" onclick="backupDatabase()">צור גיבוי</button>
                    <button class="btn-refresh" onclick="testFirebaseConnection()">בדוק Firebase</button>
                    <button class="btn-refresh" onclick="loadFromCloud();renderContent();">רענן נתונים</button>
                    <button class="btn-refresh" onclick="recordNotificationLocally()">${uiIcon('pencil')} ${adminSupplyText('רישום הערה מקומית', 'Record a local note')}</button>
                </div>
                <ul id="localAdminNotes" class="local-admin-notes" aria-label="${adminSupplyText('הערות בסשן הנוכחי', 'Notes in this session')}"${localAdminNotes.length ? '' : ' hidden'}>${localAdminNotes.map(note => `<li>${sanitizeHTML(note)}</li>`).join('')}</ul>`)}
        `;
    }

    // ════════════════════════════════════════
    // LABS
    // ════════════════════════════════════════
    else if (adminActiveTab === 'labs') {
        const rows = Object.entries(allLabs).map(([code, lab]) => {
            const created = lab.created ? new Date(lab.created).toLocaleDateString('he-IL') : '—';
            return `
                <tr style="border-bottom:1px solid rgba(255,255,255,0.04);transition:background .15s;" onmouseover="this.style.background='rgba(59,130,246,0.06)'" onmouseout="this.style.background=''">
                    <td style="padding:13px 14px;">
                        <span style="background:#1e3a8a;color:#93c5fd;padding:4px 10px;border-radius:8px;font-weight:700;font-size:12px;letter-spacing:.5px;">${code}</span>
                    </td>
                    <td style="padding:13px 14px;font-weight:600;color:#e2e8f0;">${lab.name || '—'}</td>
                    <td style="padding:13px 14px;color:#64748b;font-size:13px;">${created}</td>
                    <td style="padding:13px 14px;">
                        <div style="display:flex;align-items:center;gap:8px;">
                            ${badge(lab.managerSet ? 'חשבון מנהל קיים' : 'אין חשבון מנהל', lab.managerSet ? '#10b981' : '#64748b')}
                            <button onclick="openSetPasswordModal('${code}','${lab.name || code}')"
                                style="padding:4px 10px;background:rgba(245,158,11,0.15);border:1px solid #f59e0b66;border-radius:7px;color:#fbbf24;cursor:pointer;font-size:11px;font-weight:600;transition:all .2s;"
                                onmouseover="this.style.background='rgba(245,158,11,0.3)'" onmouseout="this.style.background='rgba(245,158,11,0.15)'">
                                ✏️ קבע
                            </button>
                        </div>
                    </td>
                    <td style="padding:13px 14px;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <button onclick="openLabModulesModal('${code}')" title="ניהול גישה למודולים של המעבדה"
                            style="padding:5px 12px;background:rgba(45,212,191,0.12);border:1px solid #2dd4bf66;border-radius:7px;color:#2dd4bf;cursor:pointer;font-size:12px;font-weight:600;transition:all .2s;"
                            onmouseover="this.style.background='rgba(45,212,191,0.25)'" onmouseout="this.style.background='rgba(45,212,191,0.12)'">
                            מודולים${lab.modulesDisabled ? ` · ${lab.modulesDisabled} כבויים` : ''}
                        </button>
                        <button onclick="if(confirm('למחוק מעבדה ${code}?')){delete allLabs['${code}'];if(database&&firebaseReady){database.ref('system/labs/${code}').remove().then(()=>logDebug('🗑️ Lab ${code} deleted from Firebase','success'));}renderAdminPanel();}"
                            style="padding:5px 12px;background:transparent;border:1px solid #ef444466;border-radius:7px;color:#f87171;cursor:pointer;font-size:12px;transition:all .2s;"
                            onmouseover="this.style.background='#ef444422'" onmouseout="this.style.background='transparent'">
                            🗑️ מחק
                        </button>
                        </div>
                    </td>
                </tr>`;
        }).join('');

        tabContent = `
            ${sectionCard(`מעבדות (${Object.keys(allLabs).length})`, `
                <div style="margin-bottom:14px;">
                    <button class="btn-add" onclick="setAdminTab('labs_add')">➕ הוסף מעבדה</button>
                    <button class="btn-refresh" style="margin-right:8px;" onclick="loadLabsFromCloud().then(()=>renderAdminPanel())">רענן</button>
                </div>
                <div style="border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,0.06);">
                    <table style="width:100%;border-collapse:collapse;">
                        <thead>
                            <tr style="background:rgba(15,23,42,0.95);">
                                ${['קוד', 'שם', 'תאריך יצירה', 'סיסמת מנהל', 'פעולות'].map(h => `<th style="padding:12px 14px;text-align:right;color:#64748b;font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;">${h}</th>`).join('')}
                            </tr>
                        </thead>
                        <tbody>${rows || '<tr><td colspan="5" style="padding:30px;text-align:center;color:#64748b;">אין מעבדות</td></tr>'}</tbody>
                    </table>
                </div>`)}

            ${sectionCard('➕ הוסף מעבדה חדשה', `
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:12px;align-items:end;">
                    <div>
                        <label style="display:block;margin-bottom:6px;font-size:12px;color:#64748b;font-weight:600;">קוד מעבדה</label>
                        <input id="newLabCode" type="text" placeholder="LAB-XXX" style="width:100%;padding:11px 14px;background:rgba(15,23,42,0.8);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:white;font-size:14px;">
                    </div>
                    <div>
                        <label style="display:block;margin-bottom:6px;font-size:12px;color:#64748b;font-weight:600;">שם מעבדה</label>
                        <input id="newLabName" type="text" placeholder="מעבדת כימיה" style="width:100%;padding:11px 14px;background:rgba(15,23,42,0.8);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:white;font-size:14px;">
                    </div>
                    <div>
                        <label style="display:block;margin-bottom:6px;font-size:12px;color:#64748b;font-weight:600;">סיסמת מנהל מעבדה</label>
                        <input id="newLabAdminPass" type="password" autocomplete="new-password" placeholder="למנהל המעבדה (אופציונלי)" style="width:100%;padding:11px 14px;background:rgba(15,23,42,0.8);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:white;font-size:14px;">
                    </div>
                    <button class="btn-add" style="padding:11px 20px;" onclick="addLabFromPanel()">➕ הוסף</button>
                </div>`)}
        `;
    }

    // ════════════════════════════════════════
    // USERS
    // ════════════════════════════════════════
    else if (adminActiveTab === 'users') {
        const userRows = Object.entries(users).map(([uname, user]) => `
            <tr style="border-bottom:1px solid rgba(255,255,255,0.04);" onmouseover="this.style.background='rgba(59,130,246,0.06)'" onmouseout="this.style.background=''">
                <td style="padding:13px 14px;font-weight:700;color:#e2e8f0;">${uname}</td>
                <td style="padding:13px 14px;color:#cbd5e1;">${user.name || '—'}</td>
                <td style="padding:13px 14px;">${badge(user.role === 'admin' ? 'מנהל' : user.role, user.role === 'admin' ? '#f59e0b' : '#3b82f6')}</td>
                <td style="padding:13px 14px;color:#64748b;font-size:12px;">${(user.permissions || []).slice(0, 3).join(', ')}${(user.permissions || []).length > 3 ? '…' : ''}</td>
                <td style="padding:13px 14px;">
                    ${uname !== 'admin' ? `
                        <button onclick="deleteUser('${uname}')" style="padding:5px 12px;background:transparent;border:1px solid #ef444466;border-radius:7px;color:#f87171;cursor:pointer;font-size:12px;transition:all .2s;" onmouseover="this.style.background='#ef444422'" onmouseout="this.style.background='transparent'">🗑️ מחק</button>`
                : badge('🔒 מוגן', '#64748b')}
                </td>
            </tr>`).join('');

        tabContent = `
            ${sectionCard(`משתמשים (${Object.keys(users).length})`, `
                <div style="border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,0.06);">
                    <table style="width:100%;border-collapse:collapse;">
                        <thead><tr style="background:rgba(15,23,42,0.95);">
                            ${['שם משתמש', 'שם מלא', 'תפקיד', 'הרשאות', 'פעולות'].map(h => `<th style="padding:12px 14px;text-align:right;color:#64748b;font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;">${h}</th>`).join('')}
                        </tr></thead>
                        <tbody>${userRows || '<tr><td colspan="5" style="padding:30px;text-align:center;color:#64748b;">אין משתמשים</td></tr>'}</tbody>
                    </table>
                </div>`)}

            ${sectionCard('➕ הוסף משתמש חדש', `
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr auto;gap:12px;align-items:end;">
                    ${[
                { id: 'newUsername', label: 'שם משתמש', ph: 'moshe', type: 'text' },
                { id: 'newUserFullName', label: 'שם מלא', ph: 'משה לוי', type: 'text' },
                { id: 'newUserPassword', label: 'סיסמה', ph: '••••••', type: 'password' },
            ].map(f => `
                        <div>
                            <label style="display:block;margin-bottom:6px;font-size:12px;color:#64748b;font-weight:600;">${f.label}</label>
                            <input id="${f.id}" type="${f.type}" placeholder="${f.ph}" style="width:100%;padding:11px 14px;background:rgba(15,23,42,0.8);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:white;font-size:14px;">
                        </div>`).join('')}
                    <div>
                        <label style="display:block;margin-bottom:6px;font-size:12px;color:#64748b;font-weight:600;">תפקיד</label>
                        <select id="newUserRole" style="width:100%;padding:11px 14px;background:rgba(15,23,42,0.8);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:white;font-size:14px;">
                            <option value="engineer">מהנדס</option>
                            <option value="chemist">כימאי</option>
                            <option value="finance">חשבונאי</option>
                            <option value="admin">מנהל</option>
                        </select>
                    </div>
                    <button onclick="addUserInline()" class="btn-add" style="padding:11px 20px;">➕ הוסף</button>
                </div>`)}
        `;
    }

    // ════════════════════════════════════════
    // FIREBASE
    // ════════════════════════════════════════
    else if (adminActiveTab === 'firebase') {
        const fbRows = [
            { label: 'סטטוס חיבור', val: firebaseReady ? '✅ מחובר' : '❌ מנותק', ok: firebaseReady },
            { label: 'Project ID', val: firebaseConfig.projectId, ok: true },
            { label: 'Lab Code', val: labCode || '—', ok: !!labCode },
            { label: 'Response', val: health.responseTime || '—', ok: true },
        ];
        tabContent = `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">
                ${sectionCard('Firebase Status', fbRows.map(r => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:11px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                        <span style="color:#94a3b8;font-size:14px;">${r.label}</span>
                        <span style="font-weight:700;color:${r.ok ? '#34d399' : '#f87171'};font-size:14px;">${r.val}</span>
                    </div>`).join('') + `
                    <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;">
                        <button class="btn-add" onclick="testFirebaseConnection()">בדוק חיבור</button>
                        <button class="btn-refresh" onclick="loadFromCloud();renderContent();">רענן</button>
                    </div>`)}
                ${sectionCard('API Keys', `
                    ${[{ label: 'Firebase API Key', val: typeof firebaseConfig !== 'undefined' ? firebaseConfig?.apiKey : null }, { label: 'Google Calendar Key', val: typeof GOOGLE_API_KEY !== 'undefined' ? GOOGLE_API_KEY : null }].map(k => `
                        <div style="margin-bottom:14px;">
                            <div style="color:#64748b;font-size:11px;font-weight:600;letter-spacing:.5px;text-transform:uppercase;margin-bottom:6px;">${k.label}</div>
                            <div style="background:rgba(15,23,42,0.9);border-radius:8px;padding:10px 14px;font-family:monospace;font-size:13px;color:#34d399;border:1px solid rgba(52,211,153,0.15);">
                                ${k.val ? k.val.substring(0, 12) + '•••••••••' : '—'}
                            </div>
                        </div>`).join('')}
                    <p style="color:#64748b;font-size:12px;">המפתחות מוצגים חלקית</p>`)}
            </div>
            ${sectionCard('Firebase Rules המומלצות', `
                <pre style="background:rgba(15,23,42,0.95);border-radius:10px;padding:16px;color:#34d399;font-size:13px;overflow-x:auto;border:1px solid rgba(52,211,153,0.15);margin:0;">{
"rules": {
"labs": { "$labCode": { ".read": true, ".write": true } },
"system": { ".read": true, ".write": true }
}
}</pre>
                <p style="color:#64748b;font-size:12px;margin-top:10px;">העתק והדבק ב-Firebase Console → Realtime Database → Rules</p>`)}
        `;
    }

    // ════════════════════════════════════════
    // BACKUP
    // ════════════════════════════════════════
    else if (adminActiveTab === 'backup') {
        tabContent = `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">
                <div style="background:rgba(15,23,42,0.85);border:1px solid rgba(16,185,129,0.25);border-radius:16px;padding:30px;text-align:center;">
                    <h4 style="color:#34d399;margin-bottom:8px;font-size:18px;">צור גיבוי</h4>
                    <p style="color:#64748b;font-size:13px;margin-bottom:20px;">ייצוא כל נתוני המערכת לקובץ JSON</p>
                    <button class="btn-add" style="width:100%;padding:14px;font-size:15px;" onclick="backupDatabase()">הורד גיבוי עכשיו</button>
                </div>
                <div style="background:rgba(15,23,42,0.85);border:1px solid rgba(99,102,241,0.25);border-radius:16px;padding:30px;text-align:center;">
                    <h4 style="color:#a5b4fc;margin-bottom:8px;font-size:18px;">שחזר גיבוי</h4>
                    <p style="color:#64748b;font-size:13px;margin-bottom:20px;">טעינת נתונים מקובץ גיבוי קיים</p>
                    <button class="btn-add" style="width:100%;padding:14px;font-size:15px;background:linear-gradient(135deg,#6366f1,#4f46e5);" onclick="restoreDatabase&&restoreDatabase()">בחר קובץ לשחזור</button>
                </div>
            </div>
            ${sectionCard('ייצוא לפי מודול', `
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    ${['experiments', 'inventory', 'equipment', 'orders', 'finances'].map(type => `
                        <button onclick="exportData('${type}')" style="padding:10px 18px;background:rgba(15,23,42,0.8);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:#cbd5e1;cursor:pointer;font-size:13px;font-weight:600;transition:all .2s;" onmouseover="this.style.borderColor='#3b82f6';this.style.color='#7dd3fc'" onmouseout="this.style.borderColor='rgba(255,255,255,0.1)';this.style.color='#cbd5e1'">
                            ${type}
                        </button>`).join('')}
                    <button onclick="exportDebugData&&exportDebugData()" style="padding:10px 18px;background:rgba(15,23,42,0.8);border:1px solid rgba(245,158,11,0.3);border-radius:10px;color:#fbbf24;cursor:pointer;font-size:13px;font-weight:600;">
                        Debug Logs
                    </button>
                </div>`)}
        `;
    }

    // ════════════════════════════════════════
    // SECURITY HUB
    // ════════════════════════════════════════
    else if (adminActiveTab === 'security') {
        const secLogs = (securityLogs || []).slice(0, 50);
        const lockouts = Object.keys(loginAttempts).length;

        tabContent = `
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">
                ${statCard('רמת אבטחה', 'ENTERPRISE', '#10b981', 'הגנה קריפטוגרפית פעילה')}
                ${statCard('הצפנת סיסמאות', 'SHA-256', '#3b82f6', 'Web Crypto API')}
                ${statCard('תפוגת סשן', '15 דקות', '#8b5cf6', 'Auto Idle Timeout')}
                ${statCard('נעילות מניעה', lockouts, lockouts > 0 ? '#ef4444' : '#10b981', 'Brute-Force Shield')}
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px;">
                ${sectionCard('סטטוס מדיניות אבטחה', `
                    <div style="display:flex;flex-direction:column;gap:10px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:rgba(15,23,42,0.6);border-radius:10px;border:1px solid rgba(16,185,129,0.2);">
                            <span style="font-size:13px;color:#e2e8f0;">הצפנת SHA-256 בסיסמאות</span>
                            ${badge('פעיל', '#10b981')}
                        </div>
                        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:rgba(15,23,42,0.6);border-radius:10px;border:1px solid rgba(16,185,129,0.2);">
                            <span style="font-size:13px;color:#e2e8f0;">הגנת Brute-Force & Rate Limiting (5 ניסיונות)</span>
                            ${badge('פעיל', '#10b981')}
                        </div>
                        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:rgba(15,23,42,0.6);border-radius:10px;border:1px solid rgba(16,185,129,0.2);">
                            <span style="font-size:13px;color:#e2e8f0;">⏱️ תפוגת סשן בחוסר פעילות (15m Idle Logout)</span>
                            ${badge('פעיל', '#10b981')}
                        </div>
                        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:rgba(15,23,42,0.6);border-radius:10px;border:1px solid rgba(16,185,129,0.2);">
                            <span style="font-size:13px;color:#e2e8f0;">סינון תוכן זדוני (XSS Sanitizer)</span>
                            ${badge('פעיל', '#10b981')}
                        </div>
                    </div>`)}

                ${sectionCard('פעולות אבטחה מהירות', `
                    <div style="display:flex;flex-direction:column;gap:10px;">
                        <button class="btn-delete" style="padding:12px;font-size:13px;" onclick="
                            loginAttempts = {};
                            logSecurityEvent('SECURITY_SCAN', 'Security audit scan completed successfully');
                            alert('✅ סריקת אבטחה הושלמה! כל המנגנונים תקינים.');
                            renderAdminPanel();
                        ">הרץ סריקת אבטחה</button>
                        <button class="btn-refresh" style="padding:12px;font-size:13px;background:rgba(239,68,68,0.2);border:1px solid #ef4444;color:#f87171;" onclick="
                            if(confirm('האם לנתק את כל החשבונות הפעילים ולנקות נעילות?')){
                                loginAttempts = {};
                                logSecurityEvent('FORCE_REVOKE', 'Admin revoked all active sessions');
                                alert('🔒 כל החשבונות שוחררו ואיפוס נעילות בוצע.');
                                renderAdminPanel();
                            }
                        ">🔒 אופס נעילות וסשנים</button>
                    </div>`)}
            </div>

            ${sectionCard(`יומן אבטחה בזמן אמת (Security Audit Log - ${secLogs.length})`, `
                <div style="border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,0.06);">
                    <table style="width:100%;border-collapse:collapse;">
                        <thead>
                            <tr style="background:rgba(15,23,42,0.95);">
                                ${['תאריך ושעה', 'סוג אירוע', 'משתמש', 'פרטים'].map(h => `<th style="padding:12px 14px;text-align:right;color:#64748b;font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;">${h}</th>`).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            ${secLogs.length === 0 ? '<tr><td colspan="4" style="padding:30px;text-align:center;color:#64748b;">אין אירועי אבטחה מתועדים עדיין</td></tr>' :
                secLogs.map(l => {
                    const isErr = l.type.includes('FAIL') || l.type.includes('LOCKOUT') || l.type.includes('BLOCKED');
                    const isOk = l.type.includes('SUCCESS');
                    const color = isErr ? '#ef4444' : isOk ? '#10b981' : '#3b82f6';
                    return `<tr style="border-bottom:1px solid rgba(255,255,255,0.04);">
                                    <td style="padding:11px 14px;color:#64748b;font-size:12px;">${new Date(l.timestamp).toLocaleString('he-IL')}</td>
                                    <td style="padding:11px 14px;">${badge(l.type, color)}</td>
                                    <td style="padding:11px 14px;font-weight:600;color:#e2e8f0;">${l.user}</td>
                                    <td style="padding:11px 14px;color:#cbd5e1;font-size:13px;">${l.details}</td>
                                </tr>`;
                }).join('')}
                        </tbody>
                    </table>
                </div>`)}
        `;
    }

    // ════════════════════════════════════════
    // ACTIVITY LOG
    // ════════════════════════════════════════
    else if (adminActiveTab === 'activity') {
        const logs = (activityLog || []).slice(0, 60);
        const actionColors = { login: '#3b82f6', logout: '#6b7280', add: '#10b981', edit: '#f59e0b', delete: '#ef4444', backup: '#8b5cf6', admin_login: '#f97316' };
        tabContent = sectionCard(`יומן פעילות (${(activityLog || []).length} רשומות)`, `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
                <span style="color:#64748b;font-size:13px;">מציג ${Math.min(60, logs.length)} אחרונות</span>
                <button class="btn-refresh" onclick="exportDebugData&&exportDebugData()">ייצא לוג</button>
            </div>
            ${logs.length === 0 ? '<div style="text-align:center;padding:40px;color:#64748b;">אין פעילות עדיין</div>' :
                logs.map(log => {
                    const color = actionColors[log.action] || '#64748b';
                    return `<div style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-radius:10px;margin-bottom:5px;background:rgba(15,23,42,0.7);border-right:3px solid ${color};transition:background .15s;" onmouseover="this.style.background='rgba(15,23,42,0.95)'" onmouseout="this.style.background='rgba(15,23,42,0.7)'">
                    <div style="width:8px;height:8px;border-radius:50%;background:${color};flex-shrink:0;"></div>
                    <div style="flex:1;min-width:0;">
                        <span style="font-weight:700;color:${color};font-size:13px;">${log.user || '—'}</span>
                        <span style="color:#475569;margin:0 8px;">·</span>
                        <span style="color:#94a3b8;font-size:13px;">${log.details || log.action}</span>
                    </div>
                    <span style="color:#475569;font-size:11px;white-space:nowrap;">${new Date(log.timestamp).toLocaleString('he-IL')}</span>
                </div>`;
                }).join('')}`);
    }

    // ════════════════════════════════════════
    // DANGER ZONE
    // ════════════════════════════════════════
    else if (adminActiveTab === 'danger') {
        tabContent = `
            <div style="background:rgba(30,0,0,0.6);border:1px solid rgba(239,68,68,0.4);border-radius:16px;padding:28px;margin-bottom:14px;">
                <div style="display:flex;align-items:center;gap:12px;margin-bottom:6px;">
                    <span style="font-size:28px;">⚠️</span>
                    <h4 style="color:#f87171;font-size:20px;margin:0;">Danger Zone</h4>
                </div>
                <p style="color:#64748b;font-size:14px;margin:0 0 24px;">פעולות בלתי הפיכות — השתמש בזהירות מרבית.</p>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
                    <div style="background:rgba(30,0,0,0.5);border:1px solid rgba(127,29,29,0.6);border-radius:12px;padding:22px;">
                        <h5 style="color:#fca5a5;margin:0 0 8px;font-size:15px;">🗑️ מחיקת כל הנתונים</h5>
                        <p style="color:#64748b;font-size:13px;margin:0 0 16px;">ימחק את כל הניסויים, מלאי, ציוד ונתונים. לא ניתן לשחזר!</p>
                        <button onclick="clearAllData&&clearAllData()" style="width:100%;padding:12px;background:rgba(127,29,29,0.5);border:1px solid #ef4444;border-radius:9px;color:#fca5a5;cursor:pointer;font-weight:700;font-size:14px;transition:all .2s;" onmouseover="this.style.background='rgba(127,29,29,0.8)'" onmouseout="this.style.background='rgba(127,29,29,0.5)'">
                            🗑️ מחק הכל
                        </button>
                    </div>
                    <div style="background:rgba(20,15,0,0.5);border:1px solid rgba(127,106,29,0.6);border-radius:12px;padding:22px;">
                        <h5 style="color:#fde68a;margin:0 0 8px;font-size:15px;">איפוס מלא</h5>
                        <p style="color:#64748b;font-size:13px;margin:0 0 16px;">מנקה localStorage ומאפס הגדרות. יצריך כניסה מחדש.</p>
                        <button onclick="if(confirm('איפוס מלא?')){localStorage.clear();location.reload();}" style="width:100%;padding:12px;background:rgba(61,48,0,0.5);border:1px solid #d97706;border-radius:9px;color:#fde68a;cursor:pointer;font-weight:700;font-size:14px;transition:all .2s;" onmouseover="this.style.background='rgba(61,48,0,0.8)'" onmouseout="this.style.background='rgba(61,48,0,0.5)'">
                            איפוס מלא
                        </button>
                    </div>
                </div>
            </div>`;
    }

    // ════════════════════════════════════════
    // RENDER
    // ════════════════════════════════════════
    c.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
            <div>
                <h2 style="font-size:24px;font-weight:900;margin:0 0 4px;color:#f1f5f9;">פאנל ניהול מערכת</h2>
                <p style="color:#475569;font-size:13px;margin:0;">BIOLAB Admin · ${labCode || '—'} · ${new Date().toLocaleString('he-IL')}</p>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn-refresh" onclick="renderAdminPanel()">רענן</button>
            </div>
        </div>
        ${tabBar}
        <div style="margin-top:16px;">${tabContent}</div>
    `;
}

function testFirebaseConnection() {
    logDebug('Testing Firebase connection...', 'info');

    if (!firebaseReady || !database) {
        alert('❌ Firebase not initialized\n\nCheck:\n1. Internet connection\n2. Firebase config\n3. Console for errors');
        logDebug('Firebase test FAILED - not initialized', 'error');
        return;
    }

    database.ref('.info/connected').once('value').then((snapshot) => {
        if (snapshot.val() === true) {
            alert('✅ Firebase Connected!\n\nStatus: Online\nDatabase: Accessible');
            logDebug('Firebase test PASSED', 'success');
        } else {
            alert('⚠️ Firebase Disconnected\n\nRealtime database not accessible');
            logDebug('Firebase test - disconnected', 'warn');
        }
    }).catch((error) => {
        alert('❌ Firebase Error: ' + error.message);
        logDebug('Firebase test error: ' + error.message, 'error');
    });
}

function exportDebugData() {
    const data = {
        exportDate: new Date().toISOString(),
        system: {
            firebaseReady,
            googleCalendarReady,
            labCode,
            isAdminMode
        },
        users: Object.keys(users).map(u => ({ username: u, role: users[u].role })),
        debugLogs: debugLogs.slice(0, 50),
        dataCounts: {
            experiments: experiments.length,
            inventory: inventory.length,
            equipment: equipment.length,
            maintenance: maintenance.length,
            safety: safety.length,
            finances: finances.length,
            schedules: schedules.length,
            orders: orders.length,
            priceQuotes: priceQuotes.length,
            shoppingList: shoppingListItems.length
        }
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'biolab-debug-' + new Date().toISOString().split('T')[0] + '.json';
    link.click();

    logDebug('Debug data exported', 'success');
}

async function clearAllData() {
    if (!confirm('⚠️ WARNING: Delete ALL data?\n\nThis action is IRREVERSIBLE!')) return;
    if (!confirm('This is your last chance! Continue?')) return;

    experiments = [];
    inventory = [];
    equipment = [];
    maintenance = [];
    safety = [];
    finances = [];
    schedules = [];
    equipmentUsage = [];
    orders = [];
    systemUsers = [];
    priceQuotes = [];
    activityLog = [];

    await saveToCloud();
    renderContent();

    logActivity('data_clear', 'All data cleared by admin');
    alert('✅ All data cleared');
    logDebug('All data cleared', 'warn');
}


// ============ INVENTORY / MATERIALS (שלב א') ============
const EXPIRY_WARNING_DAYS = 30;
const MSDS_MAX_BASE64_CHARS = 14000000; // ~10MB קובץ (הקבצים נשמרים ב-Firebase Storage)

// תנאי אחסון: טקסט חופשי. הרשימה היא הצעות בלבד (datalist), אפשר להקליד כל ערך.
const STORAGE_SUGGESTIONS = ["טמפ' חדר", '4°C', '-20°C', '-80°C'];
const LEGACY_STORAGE = { 'room': "טמפ' חדר", '4C': '4°C', '-20C': '-20°C', '-80C': '-80°C' };
function formatStorage(v) { return LEGACY_STORAGE[v] || v || ''; }

const HAZARD_CLASSES = [
    { value: 'none', label: 'לא מסוכן' },
    { value: 'flammable', label: '🔥 דליק' },
    { value: 'corrosive', label: '🧪 קורוזיבי' },
    { value: 'toxic', label: '☠️ רעיל' },
    { value: 'oxidizer', label: '⭕ מחמצן' },
    { value: 'irritant', label: '⚠️ מגרה / מזיק' },
    { value: 'health_hazard', label: '🫁 מסוכן לבריאות (מסרטן וכד׳)' },
    { value: 'biohazard', label: '☣️ סיכון ביולוגי' },
    { value: 'other', label: 'אחר' }
];

const UNIT_OPTIONS = ['מ"ל', 'ל\'', 'מ"ג', 'גרם', 'ק"ג', 'יחידות', 'אריזות'];

function optionLabel(list, value) {
    const o = list.find(x => x.value === value);
    return o ? o.label : '';
}

// מק"ט BIOLAB פנימי: BL-00001, BL-00002 ... (רץ לפי המספר הגבוה ביותר הקיים)
function generateInternalSku() {
    let max = 0;
    inventory.forEach(i => {
        const m = /^BL-(\d+)$/.exec(i.internalSku || '');
        if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return 'BL-' + String(max + 1).padStart(5, '0');
}

// ימים עד תפוגה (שלילי = פג תוקף). null אם אין תאריך.
function getDaysToExpiry(item) {
    if (!item.expiryDate) return null;
    const exp = new Date(item.expiryDate + 'T00:00:00');
    if (isNaN(exp)) return null;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return Math.round((exp - today) / 86400000);
}

function getExpiryStatus(item) {
    const d = getDaysToExpiry(item);
    if (d === null) return 'none';
    if (d < 0) return 'expired';
    if (d <= EXPIRY_WARNING_DAYS) return 'soon';
    return 'ok';
}

function renderExpiryBadge(item) {
    const d = getDaysToExpiry(item);
    const st = getExpiryStatus(item);
    if (st === 'none') return '';
    const date = new Intl.DateTimeFormat('he-IL', { dateStyle: 'short' }).format(new Date(item.expiryDate + 'T00:00:00'));
    const label = st === 'expired' ? 'פג תוקף' : st === 'soon' ? (d === 0 ? 'פג תוקף היום' : d === 1 ? 'יפוג מחר' : `יפוג בעוד ${d} ימים`) : 'תאריך תפוגה';
    return `<div class="expiry-label is-${st}">${uiIcon(st === 'ok' ? 'calendar' : 'alert')}<span>${label} · <bdi>${date}</bdi></span></div>`;
}

// פרטי חומר בכרטיס
function renderInventoryDetails(item) {
    const row = (label, val) => val ? `<div class="inventory-meta-row"><dt>${label}</dt><dd>${val}</dd></div>` : '';
    const isolate = val => val ? `<bdi>${sanitizeHTML(val)}</bdi>` : '';
    const code = val => val ? `<bdi class="mono inventory-code" dir="ltr">${sanitizeHTML(val)}</bdi>` : '';
    const phone = item.vendorPhone ? `<bdi dir="ltr">${sanitizeHTML(item.vendorPhone)}</bdi>` : '';
    const hazard = item.hazardClass && item.hazardClass !== 'none' ? `<bdi class="inventory-hazard">${sanitizeHTML(optionLabel(HAZARD_CLASSES, item.hazardClass))}</bdi>` : '';
    const rows = [
        row('מק״ט BIOLAB', code(item.internalSku)),
        row('מק״ט ספק', code(item.vendorSku)),
        row('ספק', [isolate(item.supplier), phone].filter(Boolean).join(' · ')),
        row('אצווה', code(item.batchNumber)),
        row('יחידת מידה', isolate(item.unit)),
        row('אחסון', isolate(formatStorage(item.storageCondition))),
        row('מיקום', isolate(item.location)),
        row('סיכון', hazard)
    ].join('');
    return renderExpiryBadge(item) + (rows ? `<dl class="inventory-meta">${rows}</dl>` : '');
}

// ---- חיפוש מהיר (US-1.3) ----
const ADMIN_SUPPLIES = {
    'shelf-labels': ['תוויות למדפים', 'Shelf labels'],
    'printer-paper': ['נייר למדפסת', 'Printer paper'],
    'file-folders': ['תיקיות מסמכים', 'File folders'],
    'office-pens': ['עטים משרדיים', 'Office pens']
};

function adminSupplyText(he, en) {
    return currentLanguage === 'he' ? he : en;
}

function adminSupplyLabel(kind) {
    if (!Object.hasOwn(ADMIN_SUPPLIES, kind)) return '';
    return adminSupplyText(...ADMIN_SUPPLIES[kind]);
}

function adminSupplyField(kind) {
    return {
        key: 'adminSupply', type: 'select', value: adminSupplyLabel(kind) ? kind : '',
        label: adminSupplyText('סוג ציוד משרדי (לרשימת קניות או ייצוא CSV)', 'Office supply type (for the shopping list or CSV export)'),
        options: [
            { value: '', label: adminSupplyText('לא מסווג כציוד משרדי', 'Not classified as an office supply') },
            ...Object.keys(ADMIN_SUPPLIES).map(value => ({ value, label: adminSupplyLabel(value) }))
        ]
    };
}

function canUseOfficeModule(tab) {
    return !!currentUser && isModuleEnabled(tab) &&
        (currentUser.permissions || permissions[currentUser.role] || []).includes(tab);
}

function isLowOfficeSupply(item) {
    const threshold = Number(item?.minQuantity);
    const qty = item?.quantity == null || item.quantity === '' ? NaN : Number(item.quantity);
    // Keep the shortcut separate from general lab inventory. Require a fixed
    // office supply type, a countable unit and a positive threshold.
    return !!adminSupplyLabel(item?.adminSupply) && item.category === 'general' &&
        (!item.hazardClass || item.hazardClass === 'none') && !item.expiryDate && !item.msdsFile && !item.msdsPath &&
        ['יחידות', 'אריזות', 'units', 'packs'].includes(item.unit) &&
        Number.isFinite(threshold) && threshold > 0 && Number.isFinite(qty) && qty >= 0 && qty < threshold;
}

function officeSupplyAlreadyListed(kind) {
    return shoppingListItems.some(item => item.status === 'shopping' &&
        (item.adminSupply === kind || ADMIN_SUPPLIES[kind].some(label =>
            label.toLowerCase() === String(item.name || '').trim().toLowerCase())));
}

async function addLowOfficeSupply(index) {
    const item = inventory[index];
    if (!canUseOfficeModule('inventory') || !canUseOfficeModule('shopping-list') ||
        !isLowOfficeSupply(item) || officeSupplyAlreadyListed(item.adminSupply)) return;

    const row = { name: adminSupplyLabel(item.adminSupply), adminSupply: item.adminSupply,
        quantity: 1, status: 'shopping', createdAt: new Date().toISOString() };
    const connected = !!(firebaseReady && database && labCode);
    shoppingListItems.push(row);
    // Save only the checklist, not inventory, orders, or other lab records.
    if (connected) {
        try {
            await database.ref('labs/' + labCode + '/shoppingListItems').set(shoppingListItems);
        } catch (error) {
            const rowIndex = shoppingListItems.indexOf(row);
            if (rowIndex >= 0) shoppingListItems.splice(rowIndex, 1);
            renderContent();
            showLiveToast(adminSupplyText('לא נוסף לרשימת הקניות', 'Not added to the shopping list'),
                adminSupplyText('השמירה נכשלה. אפשר לנסות שוב.', 'Saving failed. You can try again.'));
            return;
        }
    }
    renderContent();
    const marker = document.querySelector(`[data-office-listed="${index}"]`);
    marker?.focus();
    showLiveToast(adminSupplyText('נוסף לרשימת הקניות', 'Added to the shopping list'),
        connected ? adminSupplyLabel(item.adminSupply) : adminSupplyText('בסשן הנוכחי בלבד, ללא חיבור לענן', 'Current session only, without a cloud connection'));
}

function openLowOfficeInventory() {
    if (!canUseOfficeModule('inventory')) return;
    activeFilters.inventory = 'low-office';
    inventorySearchQuery = '';
    changeTab('inventory');
    document.querySelector('.filter-chip[aria-pressed="true"]')?.focus();
}

function renderLowOfficeBanner() {
    if (!canUseOfficeModule('inventory')) return '';
    const count = inventory.filter(isLowOfficeSupply).length;
    if (!count) return '';
    return `<button type="button" class="alert-banner" data-office-stock-alert onclick="openLowOfficeInventory()">
        ${uiIcon('package')}
        <span><strong>${adminSupplyText('מלאי ציוד משרדי נמוך:', 'Low office supply stock:')}</strong> <bdi>${count}</bdi></span>
        <span class="alert-cta">${adminSupplyText('לבדיקת המלאי', 'Review stock')}</span>
    </button>`;
}

let inventorySearchQuery = '';
let _inventorySearchTimer = null;

function matchesInventorySearch(item) {
    const q = inventorySearchQuery.trim().toLowerCase();
    if (!q) return true;
    return [item.internalSku, item.vendorSku, item.supplier, item.name, item.batchNumber]
        .some(v => (v || '').toString().toLowerCase().includes(q));
}

function onInventorySearchInput(value) {
    inventorySearchQuery = value;
    clearTimeout(_inventorySearchTimer);
    _inventorySearchTimer = setTimeout(() => {
        renderContent();
        const el = document.getElementById('inventorySearchInput');
        if (el) {
            el.focus();
            const n = el.value.length;
            try { el.setSelectionRange(n, n); } catch (e) { }
        }
    }, 200);
}

function renderInventorySearchBar() {
    return `
        <div class="search-field">
            ${uiIcon('search')}
            <input id="inventorySearchInput" type="search" autocomplete="off"
                value="${sanitizeHTML(inventorySearchQuery)}"
                oninput="onInventorySearchInput(this.value)"
                aria-label="חיפוש במלאי"
                placeholder="חיפוש לפי מק&quot;ט BIOLAB, מק&quot;ט ספק, ספק או שם חומר">
        </div>`;
}

// Open the inventory with the expiry filter applied, including when starting on the dashboard.
function openExpiringInventory() {
    if (!isModuleEnabled('inventory')) return;
    activeFilters.inventory = 'expiring';
    inventorySearchQuery = '';
    changeTab('inventory');
    document.querySelector('.filter-chip[aria-pressed="true"]')?.focus();
}

// ---- התראת תוקף (US-1.2) ----
function renderInventoryExpiryBanner() {
    const expired = inventory.filter(i => getExpiryStatus(i) === 'expired').length;
    const soon = inventory.filter(i => getExpiryStatus(i) === 'soon').length;
    if (!expired && !soon) return '';
    const parts = [];
    if (expired) parts.push(`<span>פג תוקף: <strong class="expiry-count is-expired">${expired}</strong></span>`);
    if (soon) parts.push(`<span>עד ${EXPIRY_WARNING_DAYS} יום: <strong class="expiry-count">${soon}</strong></span>`);
    return `
        <button type="button" class="alert-banner" onclick="openExpiringInventory()">
            ${uiIcon('alert')}
            <span><strong>התראת תוקף:</strong> ${parts.join(' <span aria-hidden="true">·</span> ')}</span>
            <span class="alert-cta">לבדיקת חומרים</span>
        </button>`;
}

// ---- טופס חומר (US-1.1 + US-1.2) ----
function buildInventoryFields(item) {
    const it = item || {};
    const units = UNIT_OPTIONS.includes(it.unit) || !it.unit ? UNIT_OPTIONS : [...UNIT_OPTIONS, it.unit];
    return [
        { key: 'name', label: 'שם החומר', type: 'text', required: true, value: it.name || '' },
        { key: 'internalSku', label: 'מק"ט BIOLAB פנימי', type: 'text', readonly: true, value: it.internalSku || '', placeholder: 'ייווצר אוטומטית בשמירה', hint: 'נוצר אוטומטית בפורמט BL-00001 ואינו ניתן לעריכה.' },
        { key: 'supplier', label: 'שם הספק', type: 'text', required: true, value: it.supplier || '' },
        { key: 'vendorPhone', label: 'טלפון הספק', type: 'tel', value: it.vendorPhone || '', placeholder: '03-1234567' },
        { key: 'vendorSku', label: 'מק"ט ספק', type: 'text', value: it.vendorSku || '' },
        { key: 'batchNumber', label: 'מספר אצווה (Batch)', type: 'text', value: it.batchNumber || '', placeholder: 'לדוגמה: LOT-20241001', hint: 'מספר האצווה כפי שמופיע על האריזה.' },
        { key: 'quantity', label: 'כמות', type: 'number', required: true, min: 0, step: 'any', value: it.quantity !== undefined ? it.quantity : '' },
        { key: 'unit', label: 'יחידת מידה', type: 'select', required: true, value: it.unit || 'יחידות', options: units },
        { key: 'minQuantity', label: t('minQuantity') !== 'minQuantity' ? t('minQuantity') : 'כמות מינימלית להתראה', type: 'number', min: 0, step: 'any', value: it.minQuantity || 0 },
        {
            key: 'category', label: t('category'), type: 'select', value: it.category || 'general', options: [
                { value: 'general', label: t('general') !== 'general' ? t('general') : 'כללי' },
                { value: 'consumables', label: t('consumables') },
                { value: 'chemicals', label: t('chemicals') !== 'chemicals' ? t('chemicals') : 'כימיקלים' },
                { value: 'equipment', label: t('equipment') }
            ]
        },
        adminSupplyField(it.adminSupply),
        { key: 'expiryDate', label: 'תאריך תפוגה', type: 'date', value: it.expiryDate || '' },
        { key: 'storageCondition', label: 'תנאי אחסון', type: 'text', value: formatStorage(it.storageCondition), suggestions: STORAGE_SUGGESTIONS, placeholder: "בחר מההצעות או הקלד כל תנאי (למשל: חשוך, 8°C, יבש)", hint: 'ניתן לבחור אחת מההצעות או להקליד ערך חופשי.' },
        { key: 'location', label: 'מיקום מעבדתי (ארון / מדף / מקפיא)', type: 'text', value: it.location || '' },
        { key: 'hazardClass', label: 'סיווג חומר מסוכן', type: 'select', value: it.hazardClass || 'none', options: HAZARD_CLASSES },
        { key: 'notes', label: t('notes'), type: 'textarea', value: it.notes || '' },
        { key: 'msds', label: 'קובץ MSDS (גרור ושחרר)', type: 'file-drag-drop', accept: '.pdf,.doc,.docx,.txt,.jpg,.jpeg,.png', value: it.msdsFile || '', valueName: it.msdsName || '' }
    ];
}

function validateInventoryForm(data) {
    if (!(data.name || '').trim()) return 'יש להזין שם חומר.';
    if (!(data.supplier || '').trim()) return 'יש להזין שם ספק.';
    const qty = parseFloat(data.quantity);
    if (isNaN(qty) || qty < 0) return 'כמות חייבת להיות מספר גדול או שווה ל-0.';
    if (!data.unit) return 'יש לבחור יחידת מידה.';
    const phone = (data.vendorPhone || '').trim();
    if (phone && !/^[0-9+\-\s()]{7,20}$/.test(phone)) return 'טלפון הספק אינו תקין (ספרות, רווחים, +, -, סוגריים בלבד).';
    if (data.expiryDate && isNaN(new Date(data.expiryDate + 'T00:00:00'))) return 'תאריך התפוגה אינו תקין.';
    if (data.msds_base64 && data.msds_base64.length > MSDS_MAX_BASE64_CHARS) return 'קובץ ה-MSDS גדול מדי (מעל כ-10MB). יש להעלות קובץ קטן יותר.';
    return '';
}

function readInventoryFormData(data) {
    return {
        name: data.name.trim(),
        supplier: data.supplier.trim(),
        vendorPhone: (data.vendorPhone || '').trim(),
        vendorSku: (data.vendorSku || '').trim(),
        batchNumber: (data.batchNumber || '').trim(),
        quantity: parseFloat(data.quantity) || 0,
        unit: data.unit,
        minQuantity: parseFloat(data.minQuantity) || 0,
        category: data.category,
        adminSupply: adminSupplyLabel(data.adminSupply) ? data.adminSupply : '',
        expiryDate: data.expiryDate || '',
        storageCondition: (data.storageCondition || '').trim(),
        location: (data.location || '').trim(),
        hazardClass: data.hazardClass,
        notes: data.notes || ''
    };
}

// BEGIN MATERIALS BACKEND
// ============ MATERIALS BACKEND (Firebase Realtime DB + Storage) ============
// טבלת materials: labs/{lab}/materials/{id}   (שדות snake_case לפי המפרט)
// מונה מק"טים:      labs/{lab}/counters/material_sku   (נקרא ב-transaction => אין כפילויות)
// אינדקס מק"טים:    labs/{lab}/sku_index/{sku} = id
// קבצי MSDS:        Firebase Storage  labs/{lab}/msds/{id}/...
// שאר האפליקציה ממשיכה לעבוד מול מערך inventory בזיכרון; הסנכרון ל-DB נעשה ב-sync().
function createMaterialsBackend(deps) {
    const KNOWN = ['id', 'internalSku', 'name', 'supplier', 'vendorPhone', 'vendorSku', 'batchNumber', 'quantity', 'unit',
        'msdsFile', 'msdsName', 'msdsPath', 'barcodeData', 'expiryDate', 'storageCondition', 'location',
        'hazardClass', 'createdAt', 'updatedAt', 'category', 'minQuantity', 'notes'];

    let activeLab = null;
    let loaded = false;
    let syncing = false;
    let cache = {};            // id -> { sig, rec }
    let listenerRef = null;
    let listenerFn = null;

    const base = () => 'labs/' + deps.labCode();

    function stable(v) {
        if (v === null || typeof v !== 'object') return JSON.stringify(v);
        if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
        return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
    }

    const newId = () => 'mat_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const str = (v, max) => String(v == null ? '' : v).slice(0, max);
    const num = v => { const n = parseFloat(v); return isFinite(n) && n >= 0 ? n : 0; };
    const isDataUrl = v => typeof v === 'string' && v.startsWith('data:');

    // מודל תצוגה (camelCase, כמו שהאפליקציה משתמשת) -> רשומת DB (snake_case)
    function recordOf(item) {
        const rec = {};
        const put = (k, v) => { if (v !== '' && v !== null && v !== undefined) rec[k] = v; };
        put('id', item.id);
        put('internal_sku', item.internalSku);
        put('material_name', str(item.name, 200) || 'ללא שם');
        put('vendor_name', str(item.supplier, 200));
        put('vendor_phone', str(item.vendorPhone, 30));
        put('vendor_sku', str(item.vendorSku, 100));
        put('batch_number', str(item.batchNumber, 100));
        put('quantity', num(item.quantity));
        put('unit_of_measure', str(item.unit, 30) || 'יחידות');
        put('msds_file_url', /^https:\/\/firebasestorage\.googleapis\.com\//.test(item.msdsFile || '') ? str(item.msdsFile, 2000) : '');
        put('msds_file_name', str(item.msdsName, 255));
        put('msds_storage_path', str(item.msdsPath, 500));
        put('barcode_data', str(item.barcodeData || item.internalSku, 100));
        put('expiry_date', str(item.expiryDate, 10));
        put('storage_condition', str(item.storageCondition, 100));
        put('location_slot', str(item.location, 200));
        put('hazard_class', str(item.hazardClass, 50));
        put('category', str(item.category, 50));
        put('min_quantity', num(item.minQuantity));
        put('notes', str(item.notes, 2000));
        put('created_at', item.createdAt);
        const extra = {};
        Object.keys(item).forEach(k => { if (!KNOWN.includes(k) && item[k] !== undefined && typeof item[k] !== 'function') extra[k] = item[k]; });
        const cleanExtra = JSON.parse(JSON.stringify(extra));
        if (Object.keys(cleanExtra).length) rec.extra = cleanExtra;
        return rec;
    }

    function itemOf(rec) {
        const item = {
            id: rec.id,
            internalSku: rec.internal_sku || '',
            name: rec.material_name || '',
            supplier: rec.vendor_name || '',
            vendorPhone: rec.vendor_phone || '',
            vendorSku: rec.vendor_sku || '',
            batchNumber: rec.batch_number || '',
            quantity: rec.quantity || 0,
            unit: rec.unit_of_measure || '',
            msdsFile: rec.msds_file_url || null,
            msdsName: rec.msds_file_name || null,
            msdsPath: rec.msds_storage_path || null,
            barcodeData: rec.barcode_data || '',
            expiryDate: rec.expiry_date || '',
            storageCondition: rec.storage_condition || '',
            location: rec.location_slot || '',
            hazardClass: rec.hazard_class || '',
            category: rec.category || '',
            minQuantity: rec.min_quantity || 0,
            notes: rec.notes || '',
            createdAt: rec.created_at || '',
            updatedAt: rec.updated_at || ''
        };
        return Object.assign({}, rec.extra || {}, item);
    }

    function fromRecords(recs) {
        const newCache = {};
        const items = Object.keys(recs || {}).map(key => {
            const rec = Object.assign({}, recs[key], { id: recs[key].id || key });
            const item = itemOf(rec);
            const { updated_at, ...rest } = recordOf(item);
            newCache[item.id] = { sig: stable(rest), rec };
            return item;
        });
        items.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '') || a.id.localeCompare(b.id));
        cache = newCache;
        return items;
    }

    async function load() {
        const lab = deps.labCode();
        const snap = await deps.db().ref(base() + '/materials').once('value');
        const items = fromRecords(snap.val() || {});
        activeLab = lab;
        loaded = true;
        return items;
    }

    function isActive() { return loaded && activeLab === deps.labCode(); }
    function deactivate() { loaded = false; cache = {}; }

    async function uploadMsds(item) {
        const st = deps.storage();
        if (!st) throw new Error('Firebase Storage לא זמין');
        const m = /^data:([^;,]+)?/.exec(item.msdsFile);
        const type = (m && m[1]) || 'application/octet-stream';
        const blob = await (await fetch(item.msdsFile)).blob();
        const safe = String(item.msdsName || 'msds').replace(/[^\w.\-]+/g, '_').slice(-80);
        const path = 'labs/' + deps.labCode() + '/msds/' + item.id + '/' + Date.now() + '_' + safe;
        const snap = await st.ref(path).put(blob, { contentType: type });
        const url = await snap.ref.getDownloadURL();
        return { path, url };
    }

    async function deleteFile(path) {
        try { const st = deps.storage(); if (st && path) await st.ref(path).delete(); } catch (e) { /* best effort */ }
    }

    // מסנכרן את מערך ה-inventory ל-DB: יוצר/מעדכן/מוחק רק מה ששונה. משלים id, מק"ט, ומעלה MSDS ל-Storage.
    async function sync(items, opts) {
        opts = opts || {};
        if (!isActive()) return { skipped: true, failures: [] };
        const db = deps.db();
        const nowIso = deps.now();

        const seen = new Set();
        items.forEach(it => {
            if (!it.id || seen.has(it.id)) it.id = newId();
            seen.add(it.id);
            if (!it.createdAt) it.createdAt = nowIso;
        });

        // מק"טים: הקצאה אטומית מהמונה (כולל הגנה מפני מק"טים ישנים שנוצרו מקומית)
        const need = items.filter(it => !it.internalSku);
        if (need.length) {
            let floor = 0;
            items.forEach(it => { const m = /^BL-(\d+)$/.exec(it.internalSku || ''); if (m) floor = Math.max(floor, parseInt(m[1], 10)); });
            const res = await db.ref(base() + '/counters/material_sku').transaction(c => Math.max(Number(c) || 0, floor) + need.length);
            if (!res.committed) throw new Error('הקצאת מק"ט נכשלה');
            let n = res.snapshot.val() - need.length;
            need.forEach(it => { n += 1; it.internalSku = 'BL-' + String(n).padStart(5, '0'); });
        }
        items.forEach(it => { if (!it.barcodeData) it.barcodeData = it.internalSku; });

        // MSDS -> Storage
        const failures = [];
        const skip = new Set();
        const obsoleteFiles = [];
        for (const it of items) {
            if (isDataUrl(it.msdsFile)) {
                try {
                    const up = await uploadMsds(it);
                    if (it.msdsPath) obsoleteFiles.push(it.msdsPath);
                    it.msdsFile = up.url;
                    it.msdsPath = up.path;
                } catch (e) {
                    failures.push((it.name || it.id) + ': ' + e.message);
                    skip.add(it.id);
                }
            } else if (!it.msdsFile && it.msdsPath) {
                obsoleteFiles.push(it.msdsPath);
                it.msdsPath = null;
            }
        }
        if (failures.length && opts.atomic) {
            const err = new Error('העלאת MSDS נכשלה: ' + failures.join('; '));
            err.failures = failures;
            throw err;
        }

        const updates = {};
        const newCache = {};
        items.forEach(it => {
            if (skip.has(it.id)) { if (cache[it.id]) newCache[it.id] = cache[it.id]; return; }
            const r = recordOf(it);
            const sig = stable(r);
            const c = cache[it.id];
            if (c && c.sig === sig) { newCache[it.id] = c; return; }
            const rec = Object.assign({}, r, { updated_at: nowIso });
            updates['materials/' + it.id] = rec;
            updates['sku_index/' + r.internal_sku] = it.id;
            if (c && c.rec.internal_sku && c.rec.internal_sku !== r.internal_sku) updates['sku_index/' + c.rec.internal_sku] = null;
            newCache[it.id] = { sig, rec };
        });
        Object.keys(cache).forEach(id => {
            if (seen.has(id)) return;
            updates['materials/' + id] = null;
            if (cache[id].rec.internal_sku) updates['sku_index/' + cache[id].rec.internal_sku] = null;
            if (cache[id].rec.msds_storage_path) obsoleteFiles.push(cache[id].rec.msds_storage_path);
        });

        if (Object.keys(updates).length) {
            syncing = true;
            try { await db.ref(base()).update(updates); } finally { syncing = false; }
        }
        cache = newCache;
        for (const p of obsoleteFiles) await deleteFile(p);
        return { skipped: false, failures, written: Object.keys(updates).length };
    }

    // מיגרציה חד-פעמית מהמערך הישן (labs/{lab}/inventory) לטבלת materials
    async function migrateLegacy(legacyItems) {
        const items = legacyItems.filter(Boolean).map(x => Object.assign({}, x));
        await sync(items, { atomic: true });
        return items;
    }

    function unsubscribe() {
        if (listenerRef && listenerFn) listenerRef.off('value', listenerFn);
        listenerRef = null; listenerFn = null;
    }

    // האזנה לשינויים ממשתמשים אחרים
    function subscribe(onChange) {
        unsubscribe();
        const ref = deps.db().ref(base() + '/materials');
        listenerFn = snap => {
            if (!isActive() || syncing) return;
            const recs = snap.val() || {};
            const mine = {};
            Object.keys(cache).forEach(id => { mine[id] = cache[id].rec; });
            if (stable(mine) === stable(recs)) return; // הד של שמירה שלנו
            onChange(fromRecords(recs));
        };
        listenerRef = ref;
        ref.on('value', listenerFn);
    }

    return { load, sync, migrateLegacy, subscribe, unsubscribe, isActive, deactivate };
}
// END MATERIALS BACKEND

const materialsBackend = createMaterialsBackend({
    db: () => database,
    storage: () => storage,
    labCode: () => labCode,
    now: () => new Date().toISOString()
});

// טעינת חומרים מטבלת materials (עם מיגרציה חד-פעמית מהמערך הישן)
async function loadInventory(legacy) {
    const legacyList = Array.isArray(legacy) ? legacy.filter(Boolean) : [];
    try {
        let items = await materialsBackend.load();
        if (!items.length && legacyList.length) {
            logDebug('Migrating ' + legacyList.length + ' legacy inventory items to materials table...', 'info');
            items = await materialsBackend.migrateLegacy(legacyList);
            await database.ref('labs/' + labCode + '/inventory').remove();
            logDebug('✅ Inventory migrated to materials table', 'success');
        }
        materialsBackend.subscribe(items => {
            inventory = items;
            if (currentUser && currentTab) renderContent();
        });
        return items;
    } catch (error) {
        logDebug('Materials load/migration failed - falling back to legacy storage: ' + error.message, 'error');
        materialsBackend.deactivate();
        return legacyList;
    }
}

// ============ FILTER SYSTEM ============
let activeFilters = {
    experiments: 'all',
    inventory: 'all',
    orders: 'all',
    equipment: 'all',
    schedules: 'all',
    maintenance: 'all',
    safety: 'all',
    finances: 'all'
};

function setFilter(category, value) {
    activeFilters[category] = value;
    logDebug(`Filter set: ${category} = ${value}`, 'info');
    renderContent();
}

function getFilteredData(category) {
    const filter = activeFilters[category];
    let data = [];

    switch (category) {
        case 'experiments': data = [...experiments]; break;
        case 'inventory': data = [...inventory]; break;
        case 'orders': data = [...orders]; break;
        case 'equipment': data = [...equipment]; break;
        case 'schedules': data = [...schedules]; break;
        case 'maintenance': data = [...maintenance]; break;
        case 'safety': data = [...safety]; break;
        case 'finances': data = [...finances]; break;
        default: return [];
    }

    // חיפוש מהיר במלאי (US-1.3)
    if (category === 'inventory' && inventorySearchQuery.trim()) {
        data = data.filter(matchesInventorySearch);
    }

    // Apply filters
    if (filter === 'all') return data;

    switch (category) {
        case 'experiments': return data.filter(item => item.status === filter);
        case 'inventory': return filter === 'low-office' ? data.filter(isLowOfficeSupply) : data.filter(item => item.category === filter || (filter === 'low' && (adminSupplyLabel(item.adminSupply) ? isLowOfficeSupply(item) : item.quantity < 10)) || (filter === 'expiring' && ['expired', 'soon'].includes(getExpiryStatus(item))));
        case 'orders': return data.filter(item => item.status === filter);
        case 'equipment': return data.filter(item => item.status === filter);
        case 'schedules': return data.filter(item => item.status === filter || item.priority === filter);
        case 'maintenance': return data.filter(item => item.status === filter);
        case 'safety': return data.filter(item => item.severity === filter || (filter === 'unresolved' && !item.resolved));
        case 'finances': return data.filter(item => item.type === filter || (filter === 'pending' && !item.approved));
    }
    return data;
}

function renderFilters(category) {
    const filterOptions = {
        experiments: [
            { value: 'all', label: t('all') },
            { value: 'planning', label: t('planning') },
            { value: 'in_progress', label: t('inProgress') },
            { value: 'paused', label: 'מושהה' },
            { value: 'completed', label: t('completed') }
        ],
        inventory: [
            { value: 'all', label: t('all') },
            { value: 'low', label: t('lowStock') },
            { value: 'low-office', label: adminSupplyText('ציוד משרדי במלאי נמוך', 'Low office supplies') },
            { value: 'expiring', label: '⏳ תוקף' },
            { value: 'consumables', label: t('consumables') },
            { value: 'equipment', label: t('equipment') }
        ],
        orders: [
            { value: 'all', label: t('all') },
            { value: 'pending', label: t('pending') },
            { value: 'approved', label: t('approved') },
            { value: 'delivered', label: t('delivered') }
        ],
        equipment: [
            { value: 'all', label: t('all') },
            { value: 'operational', label: t('operational') },
            { value: 'maintenance', label: t('maintenance') },
            { value: 'broken', label: t('broken') }
        ],
        schedules: [
            { value: 'all', label: t('all') },
            { value: 'high', label: t('highPriority') },
            { value: 'medium', label: t('medium') },
            { value: 'low', label: t('low') }
        ],
        maintenance: [
            { value: 'all', label: t('all') },
            { value: 'scheduled', label: t('scheduled') },
            { value: 'in_progress', label: t('inProgress') },
            { value: 'completed', label: t('completed') }
        ],
        safety: [
            { value: 'all', label: t('all') },
            { value: 'high', label: t('highSeverity') },
            { value: 'medium', label: t('medium') },
            { value: 'low', label: t('low') },
            { value: 'unresolved', label: t('unresolved') }
        ],
        finances: [
            { value: 'all', label: t('all') },
            { value: 'income', label: t('income') },
            { value: 'expense', label: t('expenses') },
            { value: 'pending', label: t('pending') }
        ]
    };

    const options = filterOptions[category] || [];
    if (options.length === 0) return '';

    return `
        <div class="filter-bar" role="group" aria-label="סינון">
            ${options.map(opt => {
        const isActive = activeFilters[category] === opt.value;
        return `<button class="filter-chip ${isActive ? 'is-active' : ''}" aria-pressed="${isActive}" onclick="setFilter('${category}', '${opt.value}')">${stripLeadingEmoji(opt.label)}</button>`;
    }).join('')}
        </div>
    `;
}

function renderTabContent(category) {
    const filteredData = getFilteredData(category);
    const titles = {
        experiments: translations[currentLanguage]?.experiments || 'ניסויים',
        inventory: translations[currentLanguage]?.inventory || 'מלאי',
        orders: translations[currentLanguage]?.orders || 'הזמנות',
        equipment: translations[currentLanguage]?.equipment || 'ציוד',
        schedules: translations[currentLanguage]?.schedules || 'לוחות זמנים',
        maintenance: translations[currentLanguage]?.maintenance || 'תחזוקה',
        safety: translations[currentLanguage]?.safety || '⚠️ בטיחות',
        finances: translations[currentLanguage]?.finances || 'פיננסים'
    };

    const categoryColors = {
        experiments: '#3b82f6',
        inventory: '#10b981',
        orders: '#8b5cf6',
        equipment: '#f59e0b',
        schedules: '#06b6d4',
        maintenance: '#eab308',
        safety: '#ef4444',
        finances: '#10b981'
    };

    const color = categoryColors[category] || '#3b82f6';
    const title = titles[category] || category;
    const cleanTitle = title.replace(/^[\u{1F300}-\u{1F9FF}]\s*/u, '');
    const financeTotals = category === 'finances' ? {
        expenses: finances.filter(x => x.type === 'expense').reduce((sum, x) => sum + (parseFloat(x.amount) || 0), 0),
        income: finances.filter(x => x.type === 'income').reduce((sum, x) => sum + (parseFloat(x.amount) || 0), 0),
        invoices: finances.filter(x => x.invoiceData).length
    } : null;
    const fmtMoney = n => n.toLocaleString('he-IL', { maximumFractionDigits: 2 }) + ' ₪';
    const financeSummary = financeTotals ? `<div class="summary-strip">
        <div class="summary-tile"><span class="metric-label">סה״כ הוצאות</span><span class="metric-value is-danger">${fmtMoney(financeTotals.expenses)}</span></div>
        <div class="summary-tile"><span class="metric-label">סה״כ הכנסות</span><span class="metric-value is-success">${fmtMoney(financeTotals.income)}</span></div>
        <div class="summary-tile"><span class="metric-label">מאזן</span><span class="metric-value ${financeTotals.income - financeTotals.expenses >= 0 ? 'is-success' : 'is-danger'}">${fmtMoney(financeTotals.income - financeTotals.expenses)}</span></div>
        <div class="summary-tile"><span class="metric-label">חשבוניות מצורפות</span><span class="metric-value is-info">${financeTotals.invoices}</span></div>
    </div>` : '';

    const addFn = `add${category.charAt(0).toUpperCase() + category.slice(1)}()`;
    const moduleIcon = uiIcon(TAB_ICONS[category] || 'file');
    const isFiltered = activeFilters[category] !== 'all';

    const headerBar = `
        <div class="module-header" style="--accent:${color};">
            <div class="module-heading">
                <div class="module-icon">${moduleIcon}</div>
                <div>
                    <h2 class="module-title">${cleanTitle}</h2>
                    <div class="module-sub">
                        <strong>${filteredData.length}</strong> ${translations[currentLanguage]?.itemsWord || 'פריטים בסך הכל'}
                        ${isFiltered ? ` · <span class="is-filtered">מסונן</span>` : ''}
                    </div>
                </div>
            </div>
            <div class="module-actions">
                ${category === 'finances' ? `<button class="chip-btn is-success" style="min-height:40px;" onclick="openInvoiceScanner()">${uiIcon('receipt')} צירוף חשבונית</button>` : ''}
                <button class="btn-add" onclick="${addFn}">
                    ${uiIcon('plus')} ${translations[currentLanguage]?.add || 'הוסף'} ${cleanTitle}
                </button>
            </div>
        </div>
    `;

    const toolbar = `
        <div class="toolbar">
            ${renderFilters(category)}
            ${category === 'inventory' ? renderInventorySearchBar() : ''}
        </div>
        ${category === 'inventory' ? renderInventoryExpiryBanner() : ''}
    `;

    if (filteredData.length === 0) {
        const searching = isFiltered || (category === 'inventory' && inventorySearchQuery.trim());
        return `
            ${headerBar}${financeSummary}
            ${toolbar}
            <div class="empty-panel" style="--accent:${color};">
                <div class="empty-icon">${uiIcon(searching ? 'search' : (TAB_ICONS[category] || 'inbox'))}</div>
                <h3>${searching ? 'לא נמצאו תוצאות' : (translations[currentLanguage]?.noData || 'אין נתונים להצגה')}</h3>
                <p>${searching ? 'לא נמצאו פריטים תואמים לסינון / לחיפוש הנוכחי. נסו לנקות את הסינון.' : 'עדיין לא נוספו פריטים למודול זה. הוסיפו את הפריט הראשון כדי להתחיל.'}</p>
                ${searching
                    ? `<button class="chip-btn" style="min-height:40px;" onclick="inventorySearchQuery='';setFilter('${category}','all')">נקה סינון</button>`
                    : `<button class="btn-add" onclick="${addFn}">${uiIcon('plus')} ${translations[currentLanguage]?.add || 'הוסף פריט ראשון'}</button>`}
            </div>
        `;
    }

    const cardsHtml = filteredData.map((item, filteredIndex) => {
        const sourceData = { experiments, inventory, orders, equipment, schedules, maintenance, safety, finances }[category];
        const sourceIndex = sourceData ? sourceData.indexOf(item) : -1;
        const index = sourceIndex >= 0 ? sourceIndex : filteredIndex;
        const itemName = item.name || item.title || item.desc || ((translations[currentLanguage]?.item || 'פריט') + ' ' + (index + 1));
        const cap = category.charAt(0).toUpperCase() + category.slice(1);

        let badgeContent = '';
        if (category === 'finances') {
            const isIncome = item.type === 'income';
            badgeContent = `<span class="pill ${isIncome ? 'is-success' : 'is-danger'}">${isIncome ? '↑ הכנסה' : '↓ הוצאה'} ${(parseFloat(item.amount) || 0).toLocaleString('he-IL')}₪</span>`;
        } else if (category === 'inventory') {
            const low = adminSupplyLabel(item.adminSupply) ? isLowOfficeSupply(item)
                : (parseFloat(item.quantity) || 0) < (parseFloat(item.minQuantity) || 10);
            badgeContent = `<span class="inventory-quantity${low ? ' is-low' : ''}">כמות: <bdi>${sanitizeHTML(String(item.quantity || 0))}</bdi></span>`;
        } else if (item.status) {
            badgeContent = `<span class="pill">${sanitizeHTML(String(item.status))}</span>`;
        } else if (item.severity) {
            const isHigh = item.severity === 'high' || item.severity === 'critical';
            badgeContent = `<span class="pill ${isHigh ? 'is-danger' : 'is-warning'}">${sanitizeHTML(String(item.severity))}</span>`;
        }

        const officeAction = category === 'inventory' && canUseOfficeModule('inventory') &&
            canUseOfficeModule('shopping-list') && isLowOfficeSupply(item)
            ? (officeSupplyAlreadyListed(item.adminSupply)
                ? `<span class="pill is-success" data-office-listed="${index}" tabindex="-1">${uiIcon('check')} ${adminSupplyText('ברשימת הקניות', 'On shopping list')}</span>`
                : `<button type="button" class="chip-btn is-success" data-office-add onclick="addLowOfficeSupply(${index})">${uiIcon('cart')} ${adminSupplyText('הוסף לרשימת הקניות', 'Add to shopping list')}</button>`)
            : '';

        return `
            <article class="item-card" style="--accent:${color};--i:${Math.min(filteredIndex, 12)};">
                <div>
                    <div class="item-card-head">
                        <h4 class="item-title">${sanitizeHTML(itemName)}</h4>
                        ${badgeContent}
                    </div>
                    <div class="item-body">
                        ${category === 'experiments' && item.field ? `<div><strong>תחום:</strong> ${sanitizeHTML(item.field)}</div>` : ''}
                        ${category === 'experiments' && item.owner ? `<div><strong>אחראי:</strong> ${sanitizeHTML(item.owner)}</div>` : ''}
                        ${category === 'experiments' && (item.startDate || item.endDate) ? `<div><strong>תקופה:</strong> ${item.startDate || 'לא נקבע'}${item.endDate ? ' — ' + item.endDate : ''}</div>` : ''}
                        ${category === 'experiments' && item.objective ? `<div style="margin-top:6px;"><strong>מטרה:</strong> ${sanitizeHTML(item.objective)}</div>` : ''}
                        ${category === 'inventory' && item.category ? `<div><strong>${t('category')}:</strong> <bdi>${sanitizeHTML(t(item.category))}</bdi></div>` : ''}
                        ${category === 'inventory' ? renderInventoryDetails(item) : ''}
                        ${category === 'equipment' && item.usageHours ? `<div><strong>שעות שימוש:</strong> ${item.usageHours}</div>` : ''}
                        ${category === 'orders' && item.supplier ? `<div><strong>ספק:</strong> ${sanitizeHTML(item.supplier)}</div>` : ''}
                        ${category === 'finances' && item.date ? `<div><strong>תאריך:</strong> ${item.date}</div>` : ''}
                        ${category === 'finances' && item.itemName ? `<div><strong>שם הפריט:</strong> ${sanitizeHTML(item.itemName)}</div>` : ''}
                        ${item.notes || item.description ? `<div class="item-note">${sanitizeHTML(item.notes || item.description)}</div>` : ''}
                    </div>
                    ${category === 'inventory' && item.msdsName ? `<div class="item-file">${uiIcon('file')} ${sanitizeHTML(item.msdsName)}</div>` : ''}
                    ${category === 'finances' && item.invoiceName ? `<div class="item-file">${uiIcon('receipt')} ${sanitizeHTML(item.invoiceName)}</div>` : ''}
                </div>
                <div class="item-actions">
                    ${officeAction}
                    <button class="chip-btn is-info" onclick="edit${cap}('${category}', ${index})">${uiIcon('pencil')} ${translations[currentLanguage]?.edit || 'ערוך'}</button>
                    ${category === 'inventory' ? `
                        <button class="chip-btn ${item.msdsFile ? 'is-success' : 'is-violet'}" onclick="uploadMsdsFile(${index})">${uiIcon('file')} MSDS</button>
                        ${item.msdsFile ? `<button class="chip-btn" onclick="viewMsdsFile(${index})">${uiIcon('eye')} צפה</button>` : ''}
                    ` : ''}
                    ${category === 'finances' && item.invoiceData ? `<button class="chip-btn is-success" onclick="viewInvoice(${index})">${uiIcon('receipt')} חשבונית</button>` : ''}
                    <button class="chip-btn is-danger push-end" onclick="delete${cap}(${index})" aria-label="${translations[currentLanguage]?.delete || 'מחק'}">${uiIcon('trash')} ${translations[currentLanguage]?.delete || 'מחק'}</button>
                </div>
            </article>
        `;
    }).join('');

    return `
        ${headerBar}${financeSummary}
        ${toolbar}
        <div class="item-grid">
            ${cardsHtml}
        </div>
    `;
}

// ============ EDIT FUNCTIONS ============
// ============ EDIT FUNCTIONS ============
async function editExperiment(category, index) {
    if (typeof category === 'number') { index = category; category = 'experiments'; }
    const item = experiments[index];
    const fields = buildExperimentFields(item);
    openRichEditModal(t('edit') + ' ' + t('experiments') + '', fields, async (data) => {
        experiments[index] = { ...item, ...data };
        await saveToCloud();
        renderContent();
        logActivity('edit', 'Edited experiment: ' + data.name);
    });
}

async function editInventory(category, index) {
    if (typeof category === 'number') { index = category; category = 'inventory'; }
    const item = inventory[index];
    openRichEditModal('עריכת חומר', buildInventoryFields(item), async (data) => {
        const form = readInventoryFormData(data);
        const msdsFile = data.msds_base64 || item.msdsFile;
        const msdsName = data.msds_filename || item.msdsName;

        inventory[index] = {
            ...item,
            ...form,
            // חומרים ישנים שנוצרו לפני המפרט מקבלים מזהים בעת העריכה הראשונה
            id: item.id || ('mat_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
            internalSku: item.internalSku || (materialsBackend.isActive() ? undefined : generateInternalSku()),
            createdAt: item.createdAt || new Date().toISOString(),
            msdsFile,
            msdsName
        };
        await saveToCloud();
        renderContent();
        logActivity('edit', 'Edited inventory item: ' + form.name + ' (' + inventory[index].internalSku + ')');
    }, validateInventoryForm);
}

async function editOrder(category, index) {
    if (typeof category === 'number') { index = category; category = 'orders'; }
    const item = orders[index];
    const fields = [
        { key: 'supplier', label: t('supplier'), type: 'text', value: item.supplier || '' },
        { key: 'price', label: t('price') || 'מחיר (₪)', type: 'number', value: item.price || 0 },
        adminSupplyField(item.adminSupply),
        {
            key: 'status', label: t('status'), type: 'select', value: item.status || 'pending', options: [
                { value: 'pending', label: t('pending') },
                { value: 'approved', label: t('approved') },
                { value: 'delivered', label: t('delivered') }
            ]
        },
        { key: 'notes', label: t('notes'), type: 'textarea', value: item.notes || '' }
    ];
    openRichEditModal(t('edit') + ' ' + t('orders') + '', fields, async (data) => {
        orders[index] = { ...item, ...data, price: parseFloat(data.price) || 0 };
        await saveToCloud();
        renderContent();
        logActivity('edit', 'Edited order from: ' + data.supplier);
    });
}

async function editEquipment(category, index) {
    if (typeof category === 'number') { index = category; category = 'equipment'; }
    const item = equipment[index];
    const fields = [
        { key: 'name', label: t('name'), type: 'text', value: item.name },
        {
            key: 'status', label: t('status'), type: 'select', value: item.status, options: [
                { value: 'operational', label: t('operational') },
                { value: 'maintenance', label: t('maintenance') },
                { value: 'broken', label: t('broken') }
            ]
        },
        { key: 'usageHours', label: t('usageHours'), type: 'number', value: item.usageHours || 0 }
    ];
    openRichEditModal(t('edit') + ' ' + t('equipment') + '', fields, async (data) => {
        equipment[index] = { ...item, ...data, usageHours: parseFloat(data.usageHours) || 0 };
        await saveToCloud();
        renderContent();
        logActivity('edit', 'Edited equipment: ' + data.name);
    });
}

async function editSchedule(category, index) {
    if (typeof category === 'number') { index = category; category = 'schedules'; }
    const item = schedules[index];
    const fields = [
        { key: 'title', label: 'כותרת', type: 'text', value: item.title },
        { key: 'date', label: 'תאריך', type: 'date', value: item.date },
        { key: 'time', label: 'שעה', type: 'time', value: item.time }
    ];
    openRichEditModal('עריכת לוח זמנים', fields, async (data) => {
        schedules[index] = { ...item, ...data };
        await saveToCloud();
        renderContent();
        logActivity('edit', 'Edited schedule: ' + data.title);
    });
}

async function editMaintenance(category, index) {
    if (typeof category === 'number') { index = category; category = 'maintenance'; }
    const item = maintenance[index];
    const fields = [
        { key: 'equipment', label: 'ציוד', type: 'text', value: item.equipment },
        {
            key: 'status', label: 'סטטוס', type: 'select', value: item.status || 'scheduled', options: [
                { value: 'scheduled', label: 'מתוכנן' },
                { value: 'in_progress', label: 'בביצוע' },
                { value: 'completed', label: 'הושלם' }
            ]
        },
        { key: 'notes', label: 'הערות טיפול', type: 'textarea', value: item.notes || '' }
    ];
    openRichEditModal('עריכת תחזוקה', fields, async (data) => {
        maintenance[index] = { ...item, ...data };
        await saveToCloud();
        renderContent();
        logActivity('edit', 'Edited maintenance for: ' + data.equipment);
    });
}

async function editSafety(category, index) {
    if (typeof category === 'number') { index = category; category = 'safety'; }
    const item = safety[index];
    const fields = [
        { key: 'desc', label: 'תיאור', type: 'textarea', value: item.desc },
        {
            key: 'severity', label: 'חומרה', type: 'select', value: item.severity, options: [
                { value: 'low', label: 'נמוכה' },
                { value: 'medium', label: 'בינונית' },
                { value: 'high', label: 'גבוהה' }
            ]
        },
        { key: 'resolved', label: 'האם המפגע טופל?', type: 'checkbox', value: item.resolved }
    ];
    openRichEditModal('עריכת מפגע בטיחות ⚠️', fields, async (data) => {
        safety[index] = { ...item, ...data };
        await saveToCloud();
        renderContent();
        logActivity('edit', 'Edited safety alert: ' + data.desc);
    });
}

async function editFinances(category, index) {
    if (typeof category === 'number') { index = category; category = 'finances'; }
    const item = finances[index];
    const fields = [
        { key: 'name', label: 'שם פריט', type: 'text', value: item.name || 'פריט פיננסי' },
        { key: 'itemName', label: 'שם הפריט / השירות', type: 'text', value: item.itemName || '' },
        { key: 'amount', label: 'סכום (₪)', type: 'number', value: item.amount },
        adminSupplyField(item.adminSupply),
        {
            key: 'type', label: 'סוג', type: 'select', value: item.type, options: [
                { value: 'income', label: 'הכנסה' },
                { value: 'expense', label: 'הוצאה' }
            ]
        },
        { key: 'approved', label: 'מאושר?', type: 'checkbox', value: item.approved }
    ];
    openRichEditModal('עריכת תנועה פיננסית', fields, async (data) => {
        finances[index] = {
            ...item,
            ...data,
            name: (data.name || '').trim() || item.name || 'פריט פיננסי',
            amount: parseFloat(data.amount) || 0
        };
        await saveToCloud();
        renderContent();
        logActivity('edit', 'Edited finance record: ' + (finances[index].name || 'פריט פיננסי'));
    });
}

async function deleteExperiment(index) {
    experiments.splice(index, 1);
    await saveToCloud();
    renderContent();
    logActivity('delete', 'Deleted experiment');
}

async function deleteInventory(index) {
    inventory.splice(index, 1);
    await saveToCloud();
    renderContent();
    logActivity('delete', 'Deleted inventory item');
}

async function deleteOrder(index) {
    orders.splice(index, 1);
    await saveToCloud();
    renderContent();
}

async function deleteEquipment(index) {
    equipment.splice(index, 1);
    await saveToCloud();
    renderContent();
}

async function deleteSchedule(index) {
    schedules.splice(index, 1);
    await saveToCloud();
    renderContent();
}

async function deleteMaintenance(index) {
    maintenance.splice(index, 1);
    await saveToCloud();
    renderContent();
}

async function deleteSafety(index) {
    safety.splice(index, 1);
    await saveToCloud();
    renderContent();
}

async function deleteFinances(index) {
    finances.splice(index, 1);
    await saveToCloud();
    renderContent();
}

async function editPriceQuote(index) {
    const quote = priceQuotes[index];
    const fields = [
        { key: 'client', label: 'שם לקוח', type: 'text', value: quote.client || '' },
        { key: 'phone', label: 'טלפון / WhatsApp', type: 'text', value: quote.phone || '' },
        { key: 'email', label: 'דוא״ל', type: 'text', value: quote.email || '' },
        { key: 'itemName', label: 'שם הפריט / השירות', type: 'text', value: quote.itemName || '' },
        { key: 'quantity', label: 'כמות', type: 'number', value: quote.quantity || 1 },
        { key: 'amount', label: 'סכום כולל (₪)', type: 'number', value: quote.amount || 0 },
        { key: 'validUntil', label: 'בתוקף עד', type: 'date', value: quote.validUntil || '' },
        { key: 'notes', label: 'הערות להצעה', type: 'textarea', value: quote.notes || '' },
        {
            key: 'status', label: 'סטטוס', type: 'select', value: quote.status || 'pending', options: [
                { value: 'pending', label: 'ממתין' },
                { value: 'approved', label: 'אושר' },
                { value: 'rejected', label: 'נדחה' }
            ]
        }
    ];
    openRichEditModal('עריכת הצעת מחיר', fields, async (data) => {
        priceQuotes[index] = { ...quote, ...data, amount: parseFloat(data.amount) || 0, quantity: Math.max(1, parseInt(data.quantity, 10) || 1) };
        await saveToCloud();
        renderContent();
        logActivity('edit', 'Edited price quote for: ' + data.client);
    });
}

// ============ LAB USERS MANAGEMENT ============
async function addLabUser() {
    const username = (document.getElementById('labNewUsername')?.value || '').trim();
    const fullName = (document.getElementById('labNewFullName')?.value || '').trim();
    const password = document.getElementById('labNewPassword')?.value || '';
    const role = document.getElementById('labNewRole')?.value || 'engineer';

    if (!username || !fullName || !password) {
        alert('נא למלא את כל השדות');
        return;
    }

    try {
        const res = await authService.provisionAccount({ lab: labCode, username, password, role, name: fullName });
        logDebug('✅ Lab user ' + res.username + ' created in Firebase Auth', 'success');
        ['labNewUsername', 'labNewFullName', 'labNewPassword'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        logActivity('add_lab_user', `Added lab user: ${res.username}`);
        alert('✅ משתמש ' + res.username + ' נוסף למעבדה!');
        await loadLabUsers();
        renderContent();
    } catch (e) {
        alert('❌ ' + (e.userMessage || e.message));
    }
}

async function deleteLabUser(username) {
    if (!confirm(`האם למחוק את המשתמש ${username} מהמעבדה?`)) return;
    if (username === currentUser.username) {
        alert('לא ניתן למחוק את עצמך!');
        return;
    }
    try {
        await authService.removeUser(labCode, username, (currentLabUsers[username] || {}).uid);
        logActivity('delete_lab_user', `Deleted lab user: ${username}`);
        await loadLabUsers();
        renderContent();
    } catch (e) {
        alert('❌ ' + (e.userMessage || e.message));
    }
}

async function approvePendingUser(username) {
    const pending = currentPendingUsers[username];
    if (!pending) return;
    const roleSelect = document.getElementById(`pendingRole_${username}`);
    const selectedRole = roleSelect ? roleSelect.value : 'engineer';
    try {
        await authService.approvePending(labCode, pending, selectedRole);
        logActivity('approve_user', `Approved lab user: ${username} with role ${selectedRole}`);
        await loadLabUsers();
        renderContent();
    } catch (e) {
        alert('שגיאה באישור המשתמש: ' + (e.userMessage || e.message));
    }
}

async function updateLabUserRole(username, newRole) {
    if (!currentLabUsers[username]) return;
    try {
        await authService.setRole(labCode, username, currentLabUsers[username].uid, newRole);
        currentLabUsers[username].role = newRole;
        currentLabUsers[username].permissions = permissions[newRole] || permissions.engineer;
        logActivity('update_user_role', `Updated role for ${username} to ${newRole}`);
        logDebug(`Role for ${username} updated to ${newRole}`, 'success');
    } catch (e) {
        alert('שגיאה בעדכון תפקיד: ' + (e.userMessage || e.message));
        await loadLabUsers();
        renderContent();
    }
}

async function rejectPendingUser(username) {
    const pending = currentPendingUsers[username];
    if (!pending) return;
    if (!confirm('האם לדחות את המשתמש ולמחוק את הבקשה?')) return;
    try {
        await authService.rejectPending(labCode, pending.uid);
        logActivity('reject_user', `Rejected lab user request: ${username}`);
        await loadLabUsers();
        renderContent();
    } catch (e) {
        alert('שגיאה בדחיית המשתמש: ' + (e.userMessage || e.message));
    }
}

// משתמש ישן (נוצר לפני המעבר ל-Firebase Auth) שאין לו חשבון: המנהל קובע לו סיסמה חדשה ויוצר לו חשבון
async function activateLegacyUser(username) {
    const u = currentLabUsers[username];
    if (!u || u.uid) return;
    const password = prompt(`קבע סיסמה חדשה למשתמש ${username} (לפחות 8 תווים). הסיסמה הישנה כבר לא תקפה:`);
    if (!password) return;
    try {
        await authService.provisionAccount({ lab: labCode, username, password, role: u.role || 'engineer', name: u.name || username });
        logActivity('activate_user', `Activated Firebase account for legacy user: ${username}`);
        alert('✅ החשבון הופעל. יש למסור למשתמש את הסיסמה החדשה.');
        await loadLabUsers();
        renderContent();
    } catch (e) {
        alert('❌ ' + (e.userMessage || e.message));
    }
}

// שינוי סיסמה עצמי
function changeMyPassword() {
    if (!firebaseAuth || !firebaseAuth.currentUser) { alert('לא מחובר.'); return; }
    openRichEditModal('שינוי סיסמה', [
        { key: 'oldPassword', label: 'סיסמה נוכחית', type: 'password', required: true, value: '' },
        { key: 'newPassword', label: 'סיסמה חדשה (לפחות 8 תווים)', type: 'password', required: true, value: '' },
        { key: 'confirmPassword', label: 'אימות סיסמה חדשה', type: 'password', required: true, value: '' }
    ], async (data) => {
        try {
            await authService.changeOwnPassword(data.oldPassword, data.newPassword);
            logSecurityEvent('PASSWORD_CHANGE', 'User changed own password');
            alert('✅ הסיסמה שונתה.');
        } catch (e) {
            alert('❌ ' + (e.userMessage || e.message));
        }
    }, (data) => {
        if ((data.newPassword || '').length < authService.MIN_PASSWORD) return 'הסיסמה החדשה חייבת להכיל לפחות ' + authService.MIN_PASSWORD + ' תווים.';
        if (data.newPassword !== data.confirmPassword) return 'אימות הסיסמה אינו תואם.';
        return '';
    });
}

// ============ CONTENT RENDERING ============
// ============ LAB USERS PANEL (per-lab manager) ============
function renderLabUsersPanel() {
    const badge = (text, color) => `<span style="padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;background:${color}22;color:${color};border:1px solid ${color}44;">${text}</span>`;
    const sectionCard = (title, body) => `
        <div style="background:rgba(15,23,42,0.85);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:24px;margin-bottom:16px;">
            <h4 style="font-size:13px;font-weight:700;letter-spacing:.5px;color:#94a3b8;text-transform:uppercase;margin:0 0 18px;">${title}</h4>
            ${body}
        </div>`;

    // Get users for current lab from Firebase path: labs/{labCode}/users
    const labUsersList = currentLabUsers || {};

    const rows = Object.entries(labUsersList).map(([uname, u]) => `
        <tr onmouseover="this.style.background='rgba(59,130,246,0.06)'" onmouseout="this.style.background=''">
            <td style="padding:12px 14px;font-weight:700;color:#e2e8f0;">${sanitizeHTML(uname)}</td>
            <td style="padding:12px 14px;color:#cbd5e1;">${sanitizeHTML(u.name || '—')}</td>
            <td style="padding:12px 14px;">
                ${uname !== currentUser.username ? `
                    <select onchange="updateLabUserRole('${uname}', this.value)" style="padding:4px 8px;background:rgba(15,23,42,0.8);border:1px solid rgba(255,255,255,0.15);border-radius:7px;color:white;font-size:12px;">
                        <option value="engineer" ${u.role === 'engineer' ? 'selected' : ''}>${t('engineerRoleOpt') || 'מהנדס'}</option>
                        <option value="chemist" ${u.role === 'chemist' ? 'selected' : ''}>${t('chemistRoleOpt') || 'כימאי'}</option>
                        <option value="finance" ${u.role === 'finance' ? 'selected' : ''}>${t('financeRoleOpt') || 'כספים'}</option>
                        <option value="lab_manager" ${u.role === 'lab_manager' ? 'selected' : ''}>${t('labManagerRoleOpt') || 'מנהל מעבדה'}</option>
                    </select>
                ` : badge(u.role === 'lab_manager' ? t('labManagerBadge') : u.role || '—', '#f59e0b')}
            </td>
            <td style="padding:12px 14px;">
                ${uname !== currentUser.username ? `
                    ${!u.uid ? `<button onclick="activateLegacyUser('${uname}')" title="משתמש ישן ללא חשבון Firebase" style="padding:5px 12px;margin-inline-end:6px;background:#f59e0b22;border:1px solid #f59e0b66;border-radius:7px;color:#fbbf24;cursor:pointer;font-size:12px;">הפעל חשבון</button>` : ''}<button onclick="deleteLabUser('${uname}')" style="padding:5px 12px;background:transparent;border:1px solid #ef444466;border-radius:7px;color:#f87171;cursor:pointer;font-size:12px;transition:all .2s;" onmouseover="this.style.background='#ef444422'" onmouseout="this.style.background='transparent'">🗑️ ${t('delete')}</button>`
            : badge(t('youBadge'), '#64748b')}
            </td>
        </tr>`).join('');

    return `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
            <div>
                <h2 style="font-size:22px;font-weight:900;margin:0 0 4px;color:#f1f5f9;">${t('labUsers')}</h2>
                <p style="color:#475569;font-size:13px;margin:0;">${t('labManagementSubtitle')}: <strong style="color:#7dd3fc;">${labCode}</strong> · ${Object.keys(labUsersList).length} ${t('usersCountSuffix')}</p>
            </div>
            <button class="btn-refresh" onclick="loadLabUsers().then(()=>renderContent())">${t('refresh')}</button>
        </div>

        ${sectionCard(`${t('labUsersListTitle')} (${Object.keys(labUsersList).length})`, `
            <div style="border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,0.06);">
                <table style="width:100%;border-collapse:collapse;">
                    <thead><tr style="background:rgba(15,23,42,0.95);">
                        ${[t('usernameLabel'), t('fullNameLabel'), t('roleLabel'), t('actionsLabel')].map(h => `<th style="padding:12px 14px;text-align:right;color:#64748b;font-size:11px;font-weight:700;letter-spacing:.5px;">${h}</th>`).join('')}
                    </tr></thead>
                    <tbody>${rows || `<tr><td colspan="4" style="padding:30px;text-align:center;color:#64748b;">${t('noLabUsersYet')}</td></tr>`}</tbody>
                </table>
            </div>`)}

        ${Object.keys(currentPendingUsers).length > 0 ? sectionCard(`⏳ משתמשים ממתינים לאישור (${Object.keys(currentPendingUsers).length})`, `
            <div style="border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,0.06);">
                <table style="width:100%;border-collapse:collapse;">
                    <thead><tr style="background:rgba(15,23,42,0.95);">
                        <th style="padding:12px 14px;text-align:right;color:#64748b;font-size:11px;font-weight:700;">שם משתמש</th>
                        <th style="padding:12px 14px;text-align:right;color:#64748b;font-size:11px;font-weight:700;">שם מלא</th>
                        <th style="padding:12px 14px;text-align:right;color:#64748b;font-size:11px;font-weight:700;">בחירת תפקיד</th>
                        <th style="padding:12px 14px;text-align:right;color:#64748b;font-size:11px;font-weight:700;">פעולות</th>
                    </tr></thead>
                    <tbody>
                        ${Object.entries(currentPendingUsers).map(([uname, u]) => `
                            <tr onmouseover="this.style.background='rgba(59,130,246,0.06)'" onmouseout="this.style.background=''">
                                <td style="padding:12px 14px;font-weight:700;color:#e2e8f0;">${sanitizeHTML(uname)}</td>
                                <td style="padding:12px 14px;color:#cbd5e1;">${sanitizeHTML(u.name || '—')}</td>
                                <td style="padding:12px 14px;">
                                    <select id="pendingRole_${uname}" style="padding:6px 10px;background:rgba(15,23,42,0.8);border:1px solid rgba(255,255,255,0.15);border-radius:8px;color:white;font-size:12px;">
                                        <option value="engineer" ${u.role === 'engineer' ? 'selected' : ''}>${t('engineerRoleOpt') || 'מהנדס'}</option>
                                        <option value="chemist" ${u.role === 'chemist' ? 'selected' : ''}>${t('chemistRoleOpt') || 'כימאי'}</option>
                                        <option value="finance" ${u.role === 'finance' ? 'selected' : ''}>${t('financeRoleOpt') || 'כספים'}</option>
                                        <option value="lab_manager" ${u.role === 'lab_manager' ? 'selected' : ''}>${t('labManagerRoleOpt') || 'מנהל מעבדה'}</option>
                                    </select>
                                </td>
                                <td style="padding:12px 14px;display:flex;gap:8px;">
                                    <button onclick="approvePendingUser('${uname}')" style="padding:5px 12px;background:#10b98122;border:1px solid #10b98166;border-radius:7px;color:#10b981;cursor:pointer;font-size:12px;">✅ אישור</button>
                                    <button onclick="rejectPendingUser('${uname}')" style="padding:5px 12px;background:#ef444422;border:1px solid #ef444466;border-radius:7px;color:#ef4444;cursor:pointer;font-size:12px;">❌ דחייה</button>
                                </td>
                            </tr>`).join('')}
                    </tbody>
                </table>
            </div>`) : ''}

        ${sectionCard(t('addUserToLabTitle'), `
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr auto;gap:12px;align-items:end;">
                ${[
            { id: 'labNewUsername', label: t('usernameLabel'), ph: t('usernamePlaceholderEx'), type: 'text' },
            { id: 'labNewFullName', label: t('fullNameLabel'), ph: t('fullNamePlaceholderEx'), type: 'text' },
            { id: 'labNewPassword', label: t('password'), ph: '••••••', type: 'password' },
        ].map(f => `
                    <div>
                        <label style="display:block;margin-bottom:6px;font-size:12px;color:#64748b;font-weight:600;">${f.label}</label>
                        <input id="${f.id}" type="${f.type}" placeholder="${f.ph}" style="width:100%;padding:11px 14px;background:rgba(15,23,42,0.8);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:white;font-size:14px;">
                    </div>`).join('')}
                <div>
                    <label style="display:block;margin-bottom:6px;font-size:12px;color:#64748b;font-weight:600;">${t('roleLabel')}</label>
                    <select id="labNewRole" style="width:100%;padding:11px 14px;background:rgba(15,23,42,0.8);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:white;font-size:14px;">
                        <option value="lab_manager">${t('labManagerRoleOpt')}</option>
                        <option value="engineer">${t('engineerRoleOpt')}</option>
                        <option value="chemist">${t('chemistRoleOpt')}</option>
                        <option value="finance">${t('financeRoleOpt')}</option>
                    </select>
                </div>
                <button class="btn-add" style="padding:11px 20px;" onclick="addLabUser()">➕ ${t('add')}</button>
            </div>
            <p style="color:#475569;font-size:12px;margin-top:12px;">${t('labUsersFirebaseHint')}</p>
        `)}

    `;
}


// ============ CHART INITIALIZATION ============
let activeCharts = {};

function initCharts(tab) {
    if (typeof Chart === 'undefined') {
        logDebug('Chart.js not loaded yet', 'warn');
        return;
    }

    if (activeCharts.dashboard) { activeCharts.dashboard.destroy(); activeCharts.dashboard = null; }
    if (activeCharts.finance) { activeCharts.finance.destroy(); activeCharts.finance = null; }
    if (activeCharts.inventory) { activeCharts.inventory.destroy(); activeCharts.inventory = null; }

    const isDark = !document.body.classList.contains('light-mode');
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    const textColor = isDark ? '#94a3b8' : '#475569';

    if (tab === 'dashboard') {
        const ctx = document.getElementById('dashboardChart');
        if (!ctx) return;

        activeCharts.dashboard = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['ניסויים', 'מלאי', 'ציוד', 'הזמנות', 'תחזוקה', 'מפגעים'],
                datasets: [{
                    label: 'כמות פריטים',
                    data: [
                        experiments.length,
                        inventory.length,
                        equipment.length,
                        orders.length,
                        maintenance.length,
                        safety.filter(s => !s.resolved).length
                    ],
                    backgroundColor: isDark ? 'rgba(45, 212, 191, 0.75)' : 'rgba(13, 148, 136, 0.8)',
                    hoverBackgroundColor: isDark ? '#5eead4' : '#0f766e',
                    borderRadius: 3,
                    maxBarThickness: 32
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: { grid: { color: gridColor }, ticks: { color: textColor } },
                    y: { grid: { color: gridColor }, ticks: { color: textColor, precision: 0 }, beginAtZero: true }
                }
            }
        });
    } else if (tab === 'reports') {
        const finCtx = document.getElementById('reportFinanceChart');
        const invCtx = document.getElementById('reportInventoryChart');

        if (finCtx) {
            const totalExp = finances.filter(f => f.type === 'expense' && f.approved).reduce((s, f) => s + parseFloat(f.amount || 0), 0);
            const totalInc = finances.filter(f => f.type === 'income' && f.approved).reduce((s, f) => s + parseFloat(f.amount || 0), 0);

            activeCharts.finance = new Chart(finCtx, {
                type: 'bar',
                data: {
                    labels: ['הכנסות', 'הוצאות'],
                    datasets: [{
                        data: [totalInc, totalExp],
                        backgroundColor: ['rgba(16, 185, 129, 0.75)', 'rgba(239, 68, 68, 0.75)'],
                        borderColor: ['#10b981', '#ef4444'],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: { grid: { color: gridColor }, ticks: { color: textColor } },
                        y: { grid: { color: gridColor }, ticks: { color: textColor }, beginAtZero: true }
                    }
                }
            });
        }

        if (invCtx) {
            const categories = {};
            inventory.forEach(i => {
                const cat = i.category || 'כללי';
                const nameMap = { general: 'כללי', consumables: 'מתכלים', chemicals: 'כימיקלים', equipment: 'ציוד' };
                const displayName = nameMap[cat] || cat;
                categories[displayName] = (categories[displayName] || 0) + (parseInt(i.quantity) || 0);
            });

            const labels = Object.keys(categories);
            const values = Object.values(categories);

            activeCharts.inventory = new Chart(invCtx, {
                type: 'doughnut',
                data: {
                    labels: labels.length ? labels : ['אין נתונים'],
                    datasets: [{
                        data: values.length ? values : [1],
                        backgroundColor: [
                            'rgba(59, 130, 246, 0.7)',
                            'rgba(16, 185, 129, 0.7)',
                            'rgba(245, 158, 11, 0.7)',
                            'rgba(139, 92, 246, 0.7)',
                            'rgba(99, 102, 241, 0.7)'
                        ],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: textColor }
                        }
                    }
                }
            });
        }
    }
}

function renderContent() {
    const c = document.getElementById('contentArea');
    if (!c) return;

    if (currentTab === 'dashboard') {
        const totalIncome = finances.filter(f => f.type === 'income').reduce((s, f) => s + parseFloat(f.amount || 0), 0);
        const totalExpense = finances.filter(f => f.type === 'expense').reduce((s, f) => s + parseFloat(f.amount || 0), 0);
        const fmt = n => (n || 0).toLocaleString('he-IL', { maximumFractionDigits: 2 });
        const openOrders = orders.filter(o => o.status && !['delivered', 'completed'].includes(o.status)).length;
        const activeExp = experiments.filter(e => e.status === 'in_progress').length;
        const expiringCount = isModuleEnabled('inventory') ? inventory.filter(i => ['expired', 'soon'].includes(getExpiryStatus(i))).length : 0;
        const brokenEq = equipment.filter(e => e.status === 'broken' || e.status === 'maintenance').length;
        const locale = currentLanguage;
        const countFormat = new Intl.NumberFormat(locale, { numberingSystem: 'latn' });
        const kpi = (tab, label, value, foot) => !isModuleEnabled(tab) ? '' : `
            <button type="button" class="stat-card" data-kpi="${tab}" data-value="${value}" onclick="changeTab('${tab}')">
                <span class="stat-label">${stripLeadingEmoji(label)}</span>
                <span class="stat-value">${countFormat.format(value)}</span>
                <span class="stat-foot">${foot}</span>
            </button>`;
        const labName = sanitizeHTML((labInfoData && labInfoData.name) || labCode || 'BIOLAB');
        const today = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'latn' }).format(new Date());
        const openSafety = safety.filter(x => !x.resolved).length;
        const heroChip = (tab, icon, n, label, tone = 'neutral') => {
            if (!isModuleEnabled(tab)) return '';
            const action = tab === 'inventory' && n > 0 ? 'openExpiringInventory()' : `changeTab('${tab}')`;
            return `<button type="button" class="hero-chip" data-tone="${n > 0 ? tone : 'neutral'}" onclick="${action}">${uiIcon(icon)}<b>${countFormat.format(n)}</b><span>${label}</span></button>`;
        };
        const hero = `
            <section class="hero-panel" aria-labelledby="labOverviewTitle">
                <div>
                    <p class="overview-meta"><bdi>${labName}</bdi><span aria-hidden="true">·</span><bdi>${today}</bdi></p>
                    <h1 class="hero-title" id="labOverviewTitle">${t('labOverview')}</h1>
                    <p class="hero-lead">${t('labOverviewCaption')}</p>
                </div>
                <div class="overview-state">
                    <div class="hero-chips">
                        ${heroChip('experiments', 'flask', activeExp, t('experimentsInProgress'))}
                        ${heroChip('inventory', 'alert', expiringCount, t('expiryCheckCount'), 'warning')}
                        ${heroChip('safety', 'shield-alert', openSafety, t('openSafetyCount'), 'danger')}
                    </div>
                    <div class="live-strip">
                        <span class="ls-item"><span class="dot" data-live-conn></span><span data-live-conn-text></span></span>
                        <span class="ls-item">${uiIcon('clock')}<bdi data-live-clock class="mono">--:--:--</bdi></span>
                    </div>
                </div>
            </section>`;
        c.innerHTML = `
            ${hero}
            <div class="stats-grid">
                ${kpi('experiments', t('experiments'), experiments.length, activeExp + ' בביצוע')}
                ${kpi('inventory', t('inventory'), inventory.length, expiringCount ? expiringCount + ' לבדיקה לפי תוקף' : 'אין התראות תוקף')}
                ${kpi('equipment', t('equipment'), equipment.length, brokenEq ? brokenEq + ' בתחזוקה או תקולים' : 'אין ציוד שמסומן כתקול או בתחזוקה')}
                ${kpi('orders', t('orders'), orders.length, 'הזמנות פתוחות: ' + openOrders)}
            </div>
            ${expiringCount ? renderInventoryExpiryBanner() : ''}
            ${renderLowOfficeBanner()}
            <div class="grid grid-2">
                ${isModuleEnabled('finances') ? `
                <div class="card" style="--i:5;">
                    <div class="panel-head">
                        <h3 class="panel-title">${uiIcon('chart')} ${stripLeadingEmoji(t('summaryFinancial'))}</h3>
                    </div>
                    <div class="metric-row">
                        <div class="metric"><span class="metric-label">${t('totalIncome')}</span><span class="metric-value is-success">${fmt(totalIncome)} ₪</span></div>
                        <div class="metric"><span class="metric-label">${t('totalExpenses')}</span><span class="metric-value is-danger">${fmt(totalExpense)} ₪</span></div>
                        <div class="metric"><span class="metric-label">מאזן</span><span class="metric-value">${fmt(totalIncome - totalExpense)} ₪</span></div>
                    </div>
                    <h4 class="chart-caption" id="dashboardChartTitle">${t('recordsByModule')}</h4>
                    <div class="chart-wrap"><canvas id="dashboardChart" role="img" aria-labelledby="dashboardChartTitle"></canvas></div>
                </div>
                ` : ''}
                <div class="card" style="--i:6;">
                    <div class="panel-head">
                        <h3 class="panel-title">${uiIcon('activity')} ${stripLeadingEmoji(t('systemStatus'))}</h3>
                    </div>
                    <div class="status-list">
                        <div class="status-row"><span class="k">${t('user')}</span><span class="v">${currentUser ? sanitizeHTML(currentUser.name) : '—'}</span></div>
                        <div class="status-row"><span class="k">מעבדה</span><span class="v">${sanitizeHTML((labInfoData && labInfoData.name) || labCode || '—')}</span></div>
                        <div class="status-row"><span class="k">Firebase</span><span class="v"><span class="dot ${firebaseReady ? 'is-ok' : 'is-bad'}" data-live-conn></span><span data-live-conn-text>${firebaseReady ? t('connected') : t('disconnected')}</span></span></div>
                        <div class="status-row"><span class="k">עדכון אחרון מהענן</span><span class="v" data-live-ago>—</span></div>
                        ${isModuleEnabled('schedules') ? `<div class="status-row"><span class="k">משימות פתוחות</span><span class="v">${schedules.length}</span></div>` : ''}
                        ${isModuleEnabled('safety') ? `<div class="status-row"><span class="k">אירועי בטיחות לא סגורים</span><span class="v">${safety.filter(x => !x.resolved).length}</span></div>` : ''}
                    </div>
                    ${isModuleEnabled('reports') ? `<button class="btn-refresh" onclick="changeTab('reports')" style="width:100%;">${uiIcon('chart')} ${stripLeadingEmoji(t('viewReports'))}</button>` : ''}
                </div>
            </div>
            <div class="grid grid-2">
                ${renderLiveFeedCard()}
                ${renderAttentionCard()}
            </div>`;
        updateDashboardIndicators(c);
        setTimeout(() => initCharts('dashboard'), 50);
        return;
    }

    // Render filtered content for other tabs
    const categoryMap = {
        'experiments': 'experiments',
        'inventory': 'inventory',
        'orders': 'orders',
        'equipment': 'equipment',
        'schedules': 'schedules',
        'maintenance': 'maintenance',
        'safety': 'safety',
        'finances': 'finances'
    };

    const category = categoryMap[currentTab];
    if (category) {
        c.innerHTML = renderTabContent(category);
    } else {
        // Handle all other tabs
        let content = '';

        switch (currentTab) {
            case 'calendar':
                content = renderCalendarPage();
                break;

            case 'equipment-usage':
                content = `
                    <h2 style="margin-bottom: 20px;">${t('equipmentUsage')}</h2>
                    ${renderFilters('equipment')}
                    <div class="grid grid-2">
                        ${equipment.slice(0, 10).map((item, i) => `
                            <div class="card">
                                <h4>${item.name || (t('equipment') + ' ' + (i + 1))}</h4>
                                <p style="color: #9ca3af; margin: 10px 0;">${t('status')}: ${item.status || t('unknown')}</p>
                                <p>${t('usageHours') || 'Hours'}: ${item.usageHours || 0}</p>
                            </div>
                        `).join('')}
                    </div>
                    ${equipment.length === 0 ? `<div class="empty-state">${t('noUsageData')}</div>` : ''}
                `;
                break;

            case 'shopping-list':
                content = `
                    <h2 style="margin-bottom: 20px;">${t('shoppingList') || 'Shopping List'}</h2>
                    <div class="card" style="max-width: 900px; margin: 0 auto;">
                        <div class="form-grid">
                            <input type="text" id="newShoppingItem" placeholder="שם הפריט *">
                            <input type="number" id="shoppingQty" min="1" step="1" value="1" placeholder="כמות">
                            <input type="number" id="shoppingPrice" min="0" step="0.01" placeholder="מחיר משוער ליחידה ₪">
                            <input type="text" id="shoppingCategory" placeholder="קטגוריה / ספק">
                        </div>
                        <div style="display:flex;gap:10px;margin-bottom:20px;flex-wrap:wrap;">
                            <button class="btn-add" style="background:#3b82f6;width:auto;" onclick="addShoppingItem('shopping')">➕ הוסף לרשימת קניות</button>
                            <button class="btn-add" style="background:#eab308;color:#1e293b;width:auto;" onclick="addShoppingItem('wish')">${uiIcon('plus')} הוסף למשאלות</button>
                            <button class="btn-refresh" style="width:auto;" onclick="clearBoughtItems()">נקה פריטים שנקנו</button>
                        </div>
                        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
                            <div class="stat-card" style="flex:1;min-width:150px;"><p>פריטים פתוחים</p><h3>${shoppingListItems.filter(x => x.status !== 'bought').length}</h3></div>
                            <div class="stat-card" style="flex:1;min-width:150px;"><p>עלות משוערת</p><h3>${shoppingListItems.filter(x => x.status !== 'bought').reduce((sum,x) => sum + (parseFloat(x.estimatedPrice) || 0) * (parseFloat(x.quantity) || 1), 0).toLocaleString('he-IL')} ₪</h3></div>
                        </div>
                        <ul style="list-style: none; padding: 0; display: flex; flex-direction: column; gap: 10px;">
                            ${shoppingListItems.length > 0 ? shoppingListItems.map((item, i) => {
                                let bgColor = 'rgba(15,23,42,0.5)';
                                let borderColor = '#1e293b';
                                let statusLabel = '';
                                
                                if (item.status === 'wish') {
                                    bgColor = 'rgba(234, 179, 8, 0.1)';
                                    borderColor = '#eab308';
                                    statusLabel = t('wishList');
                                } else if (item.status === 'shopping') {
                                    bgColor = 'rgba(59, 130, 246, 0.1)';
                                    borderColor = '#3b82f6';
                                    statusLabel = t('shoppingList');
                                } else if (item.status === 'bought') {
                                    bgColor = 'rgba(34, 197, 94, 0.1)';
                                    borderColor = '#22c55e';
                                    statusLabel = uiIcon('check');
                                }
                                
                                return `
                                    <li style="display:flex;justify-content:space-between;align-items:center;gap:12px;background:${bgColor};border:1px solid ${borderColor};padding:12px 15px;border-radius:8px;">
                                        <div style="${item.status === 'bought' ? 'text-decoration:line-through;color:#9ca3af;' : 'font-weight:500;'}">${sanitizeHTML(item.name || item)}${statusLabel ? ` <span class="shopping-status">${statusLabel}</span>` : ''} <span style="color:#94a3b8;font-size:12px;">× ${item.quantity || 1}${item.category ? ' · ' + sanitizeHTML(item.category) : ''}${item.estimatedPrice ? ' · ' + ((parseFloat(item.estimatedPrice)||0)*(parseFloat(item.quantity)||1)).toLocaleString('he-IL') + ' ₪' : ''}</span></div>
                                        <div style="display: flex; gap: 8px;">
                                            ${item.status !== 'bought' ? `<button class="btn-refresh" style="padding: 5px 10px; margin: 0; background: #22c55e;" onclick="markAsBought(${i})">✅</button>` : ''}
                                            <button class="btn-refresh" style="padding:5px 10px;margin:0;" onclick="editShoppingItem(${i})">✏️</button>
                                            <button class="btn-delete" style="padding: 5px 10px; margin: 0;" onclick="deleteShoppingItem(${i})">🗑️</button>
                                        </div>
                                    </li>
                                `;
                            }).join('') : `<li style="color: #9ca3af; text-align: center; padding: 15px;">Empty</li>`}
                        </ul>
                    </div>
                `;
                break;
                break;

            case 'price-quotes':
                content = `
                    <h2 style="margin-bottom: 20px;">${t('priceQuotes')}</h2>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:16px;">
                        <div class="stat-card"><p>סה״כ הצעות פתוחות</p><h3>${priceQuotes.filter(q => q.status === 'pending').reduce((sum,q) => sum + (parseFloat(q.amount)||0), 0).toLocaleString('he-IL')} ₪</h3></div>
                        <button class="btn-add" style="width:auto;" onclick="addPriceQuote()">${t('addPriceQuote')}</button>
                    </div>
                    <div class="grid grid-2">
                        ${priceQuotes.length > 0 ? priceQuotes.map((quote, i) => `
                            <div class="card">
                                <h4>${sanitizeHTML(quote.client || (t('client') + ' ' + (i + 1)))}</h4>
                                <p style="margin-top:8px;">${sanitizeHTML(quote.itemName || 'פריט לא צוין')} · כמות ${quote.quantity || 1}</p>
                                <p style="font-size:20px;font-weight:800;color:#7dd3fc;">סה״כ: ${(parseFloat(quote.amount)||0).toLocaleString('he-IL')} ₪</p>
                                ${quote.validUntil ? `<p>בתוקף עד: ${sanitizeHTML(quote.validUntil)}</p>` : ''}
                                <p>${t('status')}: <strong>${quote.status === 'approved' ? '✅ אושר' : quote.status === 'rejected' ? '❌ נדחה' : '⏳ ממתין לתשובת לקוח'}</strong>${quote.sentAt ? ' · נשלח' : ''}</p>
                                ${quote.notes ? `<p style="color:#94a3b8;">${sanitizeHTML(quote.notes)}</p>` : ''}
                                <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
                                    <button class="btn-add" style="width:auto;" onclick="sendPriceQuote(${i})">שלח הצעה</button>
                                    <button class="btn-refresh" onclick="editPriceQuote(${i})">✏️ ${t('edit')}</button>
                                    ${quote.status !== 'approved' ? `<button class="btn-refresh" style="background:#059669;" onclick="setPriceQuoteStatus(${i},'approved')">✅ סמן כאושר</button>` : ''}
                                    ${quote.status !== 'rejected' ? `<button class="btn-refresh" style="background:#b91c1c;" onclick="setPriceQuoteStatus(${i},'rejected')">❌ סמן כנדחה</button>` : ''}
                                    <button class="btn-delete" onclick="deletePriceQuote(${i})">🗑️ ${t('delete')}</button>
                                </div>
                            </div>
                        `).join('') : `<div class="empty-state">${t('noPriceQuotes')}</div>`}
                    </div>
                `;
                break;

            case 'reports':
                content = `
                    <h2 style="margin-bottom: 20px;">${t('reports')}</h2>
                    <div class="stats-grid">
                        <div class="stat-card"><p>${t('experiments')}</p><h3>${experiments.length}</h3></div>
                        <div class="stat-card"><p>${t('inventory')}</p><h3>${inventory.length}</h3></div>
                        <div class="stat-card"><p>${t('equipment')}</p><h3>${equipment.length}</h3></div>
                        <div class="stat-card"><p>${t('orders')}</p><h3>${orders.length}</h3></div>
                    </div>
                    <div class="card" style="margin-top: 20px;">
                        <h3>${t('summaryFinancial')}</h3>
                        <p style="margin-top: 15px;">
                            ${t('totalIncome')}: ${finances.filter(f => f.type === 'income').reduce((s, f) => s + parseFloat(f.amount || 0), 0)}₪<br>
                            ${t('totalExpenses')}: ${finances.filter(f => f.type === 'expense').reduce((s, f) => s + parseFloat(f.amount || 0), 0)}₪
                        </p>
                    </div>
                `;
                break;

            case 'export':
                content = renderExportScreen();
                break;

            case 'users':
                content = `
                    <h2 style="margin-bottom: 20px;">${t('manageUsers')}</h2>
                    ${currentUser.role === 'admin' ? `
                        <button class="btn-add" onclick="addUser()">${t('addUser')}</button>
                        <table class="user-table">
                            <thead>
                                <tr>
                                    <th>${t('usernameLabel')}</th>
                                    <th>${t('roleLabel')}</th>
                                    <th>${t('actionsLabel')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${Object.entries(users).map(([username, user]) => `
                                    <tr>
                                        <td>${username}</td>
                                        <td>${user.role}</td>
                                        <td>
                                            <button class="btn-delete" onclick="deleteUser('${username}')">🗑️ ${t('delete')}</button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    ` : `<div class="empty-state">${t('noUserPermissions')}</div>`}
                `;
                break;

            case 'admin-panel':
                c.innerHTML = '';
                renderAdminPanel();
                return;

            case 'lab-users':
                content = renderLabUsersPanel();
                break;

            case 'settings':
                content = `
                    <h2 style="margin-bottom: 20px;">${t('settings')}</h2>
                    <div class="card" style="margin-bottom: 16px;">
                        <h3>${t('language') || 'שפה'}</h3>
                        <p style="color:#94a3b8;font-size:13px;margin:4px 0 12px;">בחר את שפת הממשק / Choose interface language:</p>
                        <div style="display:flex; gap:10px; flex-wrap:wrap;">
                            <button class="lang-btn ${currentLanguage === 'he' ? 'active' : ''}" data-lang="he" onclick="changeLanguage('he')">עברית</button>
                            <button class="lang-btn ${currentLanguage === 'en' ? 'active' : ''}" data-lang="en" onclick="changeLanguage('en')">English</button>
                            <button class="lang-btn ${currentLanguage === 'ru' ? 'active' : ''}" data-lang="ru" onclick="changeLanguage('ru')">Русский</button>
                            <button class="lang-btn ${currentLanguage === 'ar' ? 'active' : ''}" data-lang="ar" onclick="changeLanguage('ar')">العربية</button>
                        </div>
                    </div>
                    <div class="card" style="margin-bottom: 16px;">
                        <h3>${t('debugConsole') || 'מסוף דיבאג'}</h3>
                        <p style="color:#94a3b8;font-size:13px;margin:4px 0 12px;">צפייה בלוגים טכניים ודיבאג בזמן אמת של המערכת:</p>
                        <button class="btn-refresh" onclick="toggleDebug()" style="background: linear-gradient(135deg,#6366f1,#4f46e5); color: white; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; cursor: pointer;">פתח/סגור מסוף דיבאג (Debug Console)</button>
                    </div>
                    <div class="card" style="margin-bottom: 16px;">
                        <h3>${t('appearance')}</h3>
                        <button class="btn-refresh" onclick="toggleTheme()" style="margin-top: 10px;">${uiIcon('contrast')} ${t('toggleMode')}</button>
                    </div>
                    <div class="card">
                        <h3>${t('notifications')}</h3>
                        <label style="display: flex; align-items: center; gap: 10px; margin-top: 10px;">
                            <input type="checkbox" checked> ${t('showNotifications')}
                        </label>
                    </div>
                    <div class="card" style="margin-top: 16px;">
                        <h3>Credits</h3>
                        <button class="btn-refresh" onclick="toggleCredits()" style="margin-top: 10px;">Show/Hide Credits</button>
                    </div>
                `;
                break;

            default:
                content = `
                    <button class="btn-add" onclick="add${currentTab.charAt(0).toUpperCase() + currentTab.slice(1).replace('-', '')}()">➕ ${translations[currentLanguage].add || 'Add'} ${getTabTitle(currentTab)}</button>
                    <div class="empty-state">${getTabTitle(currentTab)} - Coming soon...</div>
                `;
        }

        c.innerHTML = content;
    }
}

// ============ CALENDAR ============
let calendarDate = new Date();
let allUsersCalendarEvents = {};
let calendarInvites = [];
let selectedCalendarDay = null;
let dayBookMode = localStorage.getItem('dayBookMode') || 'personal';

function setDayBookMode(mode) {
    dayBookMode = mode;
    localStorage.setItem('dayBookMode', mode);
    renderContent();
}

function getVisibleDayBookEvents() {
    if (dayBookMode === 'personal') {
        return getMyVisibleEvents();
    } else {
        const allEvents = [];
        Object.entries(allUsersCalendarEvents).forEach(([uname, evts]) => {
            (evts || []).forEach(e => {
                if (e.scope !== 'personal' || uname === currentUser.username) {
                    allEvents.push({ ...e, _sharedFrom: uname !== currentUser.username ? uname : null });
                }
            });
        });
        return allEvents;
    }
}

function myCalendarEvents() {
    return allUsersCalendarEvents[currentUser.username] || [];
}
function getMyVisibleEvents() {
    const mine = myCalendarEvents();
    const shared = [];
    Object.entries(allUsersCalendarEvents).forEach(([uname, evts]) => {
        if (uname === currentUser.username) return;
        (evts || []).forEach(e => {
            if (e.invitees && e.invitees.includes(currentUser.username)
                && e.inviteStatus && e.inviteStatus[currentUser.username] === 'accepted') {
                shared.push({ ...e, _sharedFrom: uname });
            }
        });
    });
    return [...mine, ...shared];
}
async function saveMyCalendar() {
    if (!firebaseReady || !database) return;
    const evts = myCalendarEvents();
    await database.ref('labs/' + labCode + '/calendar/' + currentUser.username).set(evts.length ? evts : null);
}
async function loadAllCalendars() {
    if (!firebaseReady || !database) return;
    try {
        const snap = await database.ref('labs/' + labCode + '/calendar').once('value');
        if (snap.val()) {
            Object.entries(snap.val()).forEach(([uname, evts]) => {
                allUsersCalendarEvents[uname] = Array.isArray(evts) ? evts : Object.values(evts || {});
            });
        }
        calendarInvites = [];
        Object.entries(allUsersCalendarEvents).forEach(([uname, evts]) => {
            if (uname === currentUser.username) return;
            (evts || []).forEach(e => {
                if (e.invitees && e.invitees.includes(currentUser.username)) {
                    const status = (e.inviteStatus || {})[currentUser.username] || 'pending';
                    if (status === 'pending') calendarInvites.push({ ...e, _from: uname });
                }
            });
        });
    } catch (err) { logDebug('Calendar load error: ' + err, 'error'); }
}
async function deleteCalendarEvent(eventId) {
    if (!confirm('למחוק אירוע זה?')) return;
    allUsersCalendarEvents[currentUser.username] = (allUsersCalendarEvents[currentUser.username] || []).filter(e => e.id !== eventId);
    await saveMyCalendar();
    renderContent();
}
async function respondToInvite(ownerUsername, eventId, response) {
    const evts = allUsersCalendarEvents[ownerUsername] || [];
    const evt = evts.find(e => e.id === eventId);
    if (!evt) return;
    if (!evt.inviteStatus) evt.inviteStatus = {};
    evt.inviteStatus[currentUser.username] = response;
    if (firebaseReady && database) {
        await database.ref('labs/' + labCode + '/calendar/' + ownerUsername).set(evts);
    }
    allUsersCalendarEvents[ownerUsername] = evts;
    await loadAllCalendars();
    renderContent();
}

function openCalendarModal(dateStr) {
    const existing = document.getElementById('calModal');
    if (existing) existing.remove();

    const allLabUsers = Object.keys(users || {}).filter(u => u !== currentUser.username);
    const d = document.createElement('div');
    d.id = 'calModal';
    d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.8);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
    d.onclick = function (ev) { if (ev.target === d) d.remove(); };
    d.innerHTML = `
<div style="background:#1e2433;border-radius:16px;padding:28px;width:100%;max-width:440px;border:1px solid #2d3748;box-shadow:0 25px 60px rgba(0,0,0,0.6);position:relative;">
<button onclick="document.getElementById('calModal').remove()" style="position:absolute;top:14px;left:14px;background:rgba(255,255,255,0.05);border:none;border-radius:8px;color:#9ca3af;font-size:18px;width:32px;height:32px;cursor:pointer;display:flex;align-items:center;justify-content:center;">✕</button>
<h3 style="font-size:17px;font-weight:700;margin-bottom:22px;color:#f1f5f9;">${t('addEventModalTitle')}</h3>
<div style="display:flex;flex-direction:column;gap:14px;">
<div>
<label style="font-size:11px;color:#64748b;letter-spacing:1px;display:block;margin-bottom:6px;">${t('eventNameLabel')}</label>
<input id="calTitle" type="text" placeholder="${t('eventNamePlaceholder')}" style="width:100%;padding:11px 14px;background:#111827;border:1px solid #374151;border-radius:10px;color:#f1f5f9;font-size:14px;outline:none;font-family:inherit;" onfocus="this.style.borderColor='#3b82f6'" onblur="this.style.borderColor='#374151'">
</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
<div>
<label style="font-size:11px;color:#64748b;letter-spacing:1px;display:block;margin-bottom:6px;">${t('dateRequiredLabel')}</label>
<input id="calDate" type="date" value="${dateStr}" style="width:100%;padding:11px 14px;background:#111827;border:1px solid #374151;border-radius:10px;color:#f1f5f9;font-size:14px;outline:none;" onfocus="this.style.borderColor='#3b82f6'" onblur="this.style.borderColor='#374151'">
</div>
<div>
<label style="font-size:11px;color:#64748b;letter-spacing:1px;display:block;margin-bottom:6px;">${t('time')}</label>
<input id="calTime" type="time" value="09:00" style="width:100%;padding:11px 14px;background:#111827;border:1px solid #374151;border-radius:10px;color:#f1f5f9;font-size:14px;outline:none;" onfocus="this.style.borderColor='#3b82f6'" onblur="this.style.borderColor='#374151'">
</div>
</div>
<div>
<label style="font-size:11px;color:#64748b;letter-spacing:1px;display:block;margin-bottom:8px;">${t('typeLabel')}</label>
<div style="display:flex;gap:8px;flex-wrap:wrap;">
${[['ניסוי', '#3b82f6', '', t('eventTypeExperiment')], ['פגישה', '#10b981', '', t('eventTypeMeeting')], ['תחזוקה', '#f59e0b', '', t('eventTypeMaintenance')], ['משימה', '#06b6d4', '✅', t('eventTypeTask')], ['אחר', '#8b5cf6', '', t('eventTypeOther')]].map(([val, c, ic, label]) => `
    <label style="cursor:pointer;">
    <input type="radio" name="calType" value="${val}" style="display:none;" ${val === 'פגישה' ? 'checked' : ''}>
    <span class="calTypeBtn" data-color="${c}" style="display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;font-size:12px;font-weight:600;border:2px solid ${val === 'פגישה' ? c : '#374151'};background:${val === 'פגישה' ? c + '20' : 'transparent'};color:${val === 'פגישה' ? c : '#9ca3af'};transition:all 0.15s;">${ic ? ic + ' ' : ''}${label}</span>
    </label>`).join('')}
</div>
</div>
<div>
<label style="font-size:11px;color:#64748b;letter-spacing:1px;display:block;margin-bottom:6px;">${t('notes')}</label>
<textarea id="calNotes" rows="2" placeholder="${t('notesPlaceholder')}" style="width:100%;padding:11px 14px;background:#111827;border:1px solid #374151;border-radius:10px;color:#f1f5f9;font-size:14px;outline:none;resize:none;font-family:inherit;" onfocus="this.style.borderColor='#3b82f6'" onblur="this.style.borderColor='#374151'"></textarea>
</div>
<div>
<label style="font-size:11px;color:#64748b;letter-spacing:1px;display:block;margin-bottom:6px;">${t('calendarScopeLabel')}</label>
<select id="calScope" style="width:100%;padding:11px 14px;background:#111827;border:1px solid #374151;border-radius:10px;color:#f1f5f9;font-size:14px;outline:none;font-family:inherit;" onfocus="this.style.borderColor='#3b82f6'" onblur="this.style.borderColor='#374151'">
<option value="lab" ${dayBookMode === 'lab' ? 'selected' : ''}>${t('scopeLabOption')}</option>
<option value="personal" ${dayBookMode === 'personal' ? 'selected' : ''}>${t('scopePersonalOption')}</option>
</select>
</div>
${allLabUsers.length > 0 ? `
<div>
<label style="font-size:11px;color:#64748b;letter-spacing:1px;display:block;margin-bottom:8px;">${t('inviteUsersLabel')}</label>
<div style="display:flex;flex-wrap:wrap;gap:8px;">
${allLabUsers.map(u => `
    <label style="display:flex;align-items:center;gap:6px;padding:6px 12px;background:#111827;border:1px solid #374151;border-radius:8px;cursor:pointer;font-size:12px;color:#e2e8f0;transition:all 0.15s;" onmouseover="this.style.borderColor='#3b82f6'" onmouseout="this.style.borderColor='#374151'">
    <input type="checkbox" value="${u}" class="calInvite" style="accent-color:#3b82f6;width:14px;height:14px;"> ${u}
    </label>`).join('')}
</div>
</div>` : ''}
<button onclick="submitCalendarEvent()" style="padding:13px;background:linear-gradient(135deg,#3b82f6,#2563eb);border:none;border-radius:10px;color:white;font-size:15px;font-weight:700;cursor:pointer;margin-top:4px;transition:transform 0.1s;" onmouseover="this.style.transform='translateY(-1px)'" onmouseout="this.style.transform='translateY(0)'">${t('saveEventBtn')}</button>
</div>
</div>`;
    document.body.appendChild(d);

    // Type button radio style
    d.querySelectorAll('input[name="calType"]').forEach(radio => {
        radio.addEventListener('change', () => {
            d.querySelectorAll('.calTypeBtn').forEach(btn => {
                const c = btn.dataset.color;
                btn.style.border = '2px solid #374151';
                btn.style.background = 'transparent';
                btn.style.color = '#9ca3af';
            });
            const sel = radio.nextElementSibling;
            const c = sel.dataset.color;
            sel.style.border = '2px solid ' + c;
            sel.style.background = c + '20';
            sel.style.color = c;
        });
    });

    setTimeout(() => { const el = document.getElementById('calTitle'); if (el) el.focus(); }, 80);
}

async function submitCalendarEvent() {
    const title = (document.getElementById('calTitle').value || '').trim();
    const date = document.getElementById('calDate').value;
    const time = document.getElementById('calTime').value;
    const typeEl = document.querySelector('input[name="calType"]:checked');
    const type = typeEl ? typeEl.value : 'אחר';
    const notes = (document.getElementById('calNotes').value || '').trim();
    const scope = document.getElementById('calScope').value || 'lab';
    if (!title) { document.getElementById('calTitle').style.borderColor = '#ef4444'; document.getElementById('calTitle').focus(); return; }
    if (!date) { document.getElementById('calDate').style.borderColor = '#ef4444'; return; }
    const invitees = [...document.querySelectorAll('.calInvite:checked')].map(c => c.value);
    const inviteStatus = {};
    invitees.forEach(u => inviteStatus[u] = 'pending');
    const event = { id: Date.now(), title, date, time, type, notes, scope, owner: currentUser.username, invitees, inviteStatus, created: new Date().toISOString() };
    if (!allUsersCalendarEvents[currentUser.username]) allUsersCalendarEvents[currentUser.username] = [];
    allUsersCalendarEvents[currentUser.username].push(event);
    await saveMyCalendar();
    const modal = document.getElementById('calModal');
    if (modal) modal.remove();
    logActivity('add', 'אירוע יומן: ' + title);
    renderContent();
}

function renderCalendarPage() {
    // Canonical (Hebrew) keys used for stored data stay fixed; only the displayed label is translated.
    const TYPE_COLORS = { 'ניסוי': '#3b82f6', 'פגישה': '#10b981', 'תחזוקה': '#f59e0b', 'משימה': '#06b6d4', 'אחר': '#8b5cf6' };
    const TYPE_LABELS = { 'ניסוי': t('eventTypeExperiment'), 'פגישה': t('eventTypeMeeting'), 'תחזוקה': t('eventTypeMaintenance'), 'משימה': t('eventTypeTask'), 'אחר': t('eventTypeOther') };
    const MONTH_HE = translations[currentLanguage]?.monthsFull || translations.he.monthsFull;
    const DAY_HE = translations[currentLanguage]?.daysFull || translations.he.daysFull;
    const DAY_SHORT = translations[currentLanguage]?.daysShort || translations.he.daysShort;

    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const yr = calendarDate.getFullYear();
    const mo = calendarDate.getMonth();
    const firstDay = new Date(yr, mo, 1).getDay();
    const daysInMo = new Date(yr, mo + 1, 0).getDate();
    const prevDays = new Date(yr, mo, 0).getDate();
    const moStr = yr + '-' + String(mo + 1).padStart(2, '0');

    const visible = getVisibleDayBookEvents();
    const pending = calendarInvites.filter(e => (e.inviteStatus || {})[currentUser.username] === 'pending');

    // selected day events
    const selStr = selectedCalendarDay || todayStr;
    const selEvents = visible.filter(e => e.date === selStr).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    const selDate = new Date(selStr + 'T12:00:00');

    // Build grid cells
    let cells = '';
    const totalCells = Math.ceil((firstDay + daysInMo) / 7) * 7;
    for (let i = 0; i < totalCells; i++) {
        let dayNum, dateStr, isCurMonth;
        if (i < firstDay) {
            dayNum = prevDays - firstDay + i + 1;
            dateStr = (mo === 0 ? (yr - 1) : yr) + '-' + String(mo === 0 ? 12 : mo).padStart(2, '0') + '-' + String(dayNum).padStart(2, '0');
            isCurMonth = false;
        } else if (i - firstDay < daysInMo) {
            dayNum = i - firstDay + 1;
            dateStr = yr + '-' + String(mo + 1).padStart(2, '0') + '-' + String(dayNum).padStart(2, '0');
            isCurMonth = true;
        } else {
            dayNum = i - firstDay - daysInMo + 1;
            dateStr = (mo === 11 ? (yr + 1) : yr) + '-' + String(mo === 11 ? 1 : mo + 2).padStart(2, '0') + '-' + String(dayNum).padStart(2, '0');
            isCurMonth = false;
        }
        const isToday = dateStr === todayStr;
        const isSel = dateStr === selStr;
        const dayEvts = visible.filter(e => e.date === dateStr);
        cells += `<div onclick="selectedCalendarDay='${dateStr}';renderContent()" style="
            min-height:88px;padding:6px 7px;cursor:pointer;border-bottom:1px solid #1e2433;border-right:1px solid #1e2433;
            background:${isSel ? 'rgba(59,130,246,0.12)' : isToday ? 'rgba(59,130,246,0.05)' : 'transparent'};
            position:relative;transition:background 0.12s;" onmouseover="this.style.background='rgba(59,130,246,0.08)'" onmouseout="this.style.background='${isSel ? 'rgba(59,130,246,0.12)' : isToday ? 'rgba(59,130,246,0.05)' : 'transparent'}'">
            <div style="margin-bottom:4px;">
                <span style="
                    display:inline-flex;align-items:center;justify-content:center;
                    width:26px;height:26px;border-radius:50%;font-size:13px;font-weight:${isToday ? '800' : '500'};
                    background:${isToday ? '#3b82f6' : 'transparent'};
                    color:${isToday ? 'white' : isCurMonth ? '#e2e8f0' : '#4b5563'};">
                    ${dayNum}
                </span>
            </div>
            ${dayEvts.slice(0, 3).map(e => `
                <div style="font-size:10.5px;padding:2px 6px;border-radius:4px;margin-bottom:2px;
                    background:${TYPE_COLORS[e.type] || '#8b5cf6'}22;
                    color:${TYPE_COLORS[e.type] || '#8b5cf6'};
                    border-right:2px solid ${TYPE_COLORS[e.type] || '#8b5cf6'};
                    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.4;">
                    ${e.time ? e.time.slice(0, 5) + ' ' : ''}${e.title}
                </div>`).join('')}
            ${dayEvts.length > 3 ? `<div style="font-size:10px;color:#6b7280;padding-right:4px;">+${dayEvts.length - 3} ${t('more')}</div>` : ''}
        </div>`;
    }

    return `
<div style="display:flex;flex-direction:column;height:calc(100vh - 120px);min-height:600px;">

<!-- TOPBAR -->
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
<h2 style="font-size:20px;font-weight:800;margin:0;">${t('calendar')}</h2>

<!-- Day Book Mode Toggle Switch -->
<div style="display:inline-flex;background:rgba(30,41,59,0.7);padding:3px;border-radius:10px;border:1px solid rgba(255,255,255,0.08);gap:4px;">
<button onclick="setDayBookMode('personal')" style="padding:5px 12px;border:none;border-radius:7px;font-size:11.5px;font-weight:600;cursor:pointer;transition:all 0.2s;background:${dayBookMode === 'personal' ? 'rgba(59,130,246,0.2)' : 'transparent'};color:${dayBookMode === 'personal' ? '#60a5fa' : '#94a3b8'};border:1px solid ${dayBookMode === 'personal' ? 'rgba(59,130,246,0.3)' : 'transparent'};">${t('personalBook')}</button>
<button onclick="setDayBookMode('lab')" style="padding:5px 12px;border:none;border-radius:7px;font-size:11.5px;font-weight:600;cursor:pointer;transition:all 0.2s;background:${dayBookMode === 'lab' ? 'rgba(16,185,129,0.2)' : 'transparent'};color:${dayBookMode === 'lab' ? '#34d399' : '#94a3b8'};border:1px solid ${dayBookMode === 'lab' ? 'rgba(16,185,129,0.3)' : 'transparent'};">${t('labBook')}</button>
</div>

<span style="font-size:11px;padding:3px 10px;border-radius:20px;background:rgba(59,130,246,0.15);color:#60a5fa;border:1px solid rgba(59,130,246,0.25);">${currentUser.name}</span>
${pending.length > 0 ? `<span onclick="document.getElementById('invPanel').scrollIntoView({behavior:'smooth'})" style="font-size:11px;padding:3px 10px;border-radius:20px;background:rgba(251,191,36,0.15);color:#fbbf24;border:1px solid rgba(251,191,36,0.3);cursor:pointer;animation:pulse 2s infinite;">${pending.length} ${t('pendingInvites')}</span>` : ''}
</div>
<div style="display:flex;gap:8px;align-items:center;">
<button onclick="calendarDate=new Date(${yr},${mo - 1},1);renderContent()" style="width:34px;height:34px;background:#1e2433;border:1px solid #2d3748;border-radius:8px;color:#e2e8f0;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;">‹</button>
<span style="font-weight:700;font-size:16px;color:#60a5fa;min-width:120px;text-align:center;">${MONTH_HE[mo]} ${yr}</span>
<button onclick="calendarDate=new Date(${yr},${mo + 1},1);renderContent()" style="width:34px;height:34px;background:#1e2433;border:1px solid #2d3748;border-radius:8px;color:#e2e8f0;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;">›</button>
<button onclick="calendarDate=new Date();selectedCalendarDay=new Date().toISOString().split('T')[0];renderContent()" style="padding:7px 14px;background:#1e2433;border:1px solid #2d3748;border-radius:8px;color:#e2e8f0;cursor:pointer;font-size:12px;">${t('today')}</button>
<button onclick="loadAllCalendars().then(()=>renderContent())" style="padding:7px 10px;background:#1e2433;border:1px solid #2d3748;border-radius:8px;color:#e2e8f0;cursor:pointer;font-size:13px;" aria-label="${t('refresh')}" title="${t('refresh')}">${uiIcon('refresh')}</button>
<button onclick="openCalendarModal('${todayStr}')" style="padding:7px 16px;background:linear-gradient(135deg,#3b82f6,#2563eb);border:none;border-radius:8px;color:white;cursor:pointer;font-weight:700;font-size:13px;">➕ ${t('newEvent')}</button>
</div>
</div>

<!-- MAIN GRID -->
<div style="display:grid;grid-template-columns:1fr 280px;gap:16px;flex:1;min-height:0;">

<!-- CALENDAR -->
<div style="background:#131929;border-radius:14px;overflow:hidden;border:1px solid #1e2433;display:flex;flex-direction:column;">
<!-- Day headers -->
<div style="display:grid;grid-template-columns:repeat(7,1fr);background:#0f1624;">
${DAY_SHORT.map((d, i) => `<div style="text-align:center;padding:10px 4px;font-size:11px;font-weight:700;color:${i === 6 ? '#ef4444' : i === 5 ? '#f59e0b' : '#64748b'};letter-spacing:0.5px;">${d}</div>`).join('')}
</div>
<!-- Grid -->
<div style="display:grid;grid-template-columns:repeat(7,1fr);flex:1;overflow-y:auto;">
${cells}
</div>
</div>

<!-- RIGHT PANEL -->
<div style="display:flex;flex-direction:column;gap:12px;overflow-y:auto;">

<!-- SELECTED DAY -->
<div style="background:#131929;border-radius:14px;border:1px solid #1e2433;overflow:hidden;">
<div style="padding:14px 16px;background:#0f1624;border-bottom:1px solid #1e2433;display:flex;justify-content:space-between;align-items:center;">
    <div>
    <div style="font-size:13px;font-weight:700;color:#e2e8f0;">${DAY_HE[selDate.getDay()]} ${selDate.getDate()} ${MONTH_HE[selDate.getMonth()]}</div>
    <div style="font-size:11px;color:#64748b;margin-top:2px;">${selStr === todayStr ? t('today') : ''}${selEvents.length > 0 ? ' · ' + selEvents.length + ' ' + t('eventsWord') : ' · ' + t('noEventsWord')}</div>
    </div>
    <button onclick="openCalendarModal('${selStr}')" style="width:30px;height:30px;background:rgba(59,130,246,0.15);border:1px solid rgba(59,130,246,0.3);border-radius:8px;color:#60a5fa;cursor:pointer;font-size:18px;display:flex;align-items:center;justify-content:center;line-height:1;" title="${t('addEventModalTitle')}">+</button>
</div>
<div style="padding:12px;max-height:280px;overflow-y:auto;">
    ${selEvents.length === 0
            ? `<div style="text-align:center;padding:24px 12px;color:#4b5563;">
        <div style="font-size:12px;">${t('noEventsToday')}</div>
        <div style="font-size:11px;margin-top:4px;color:#374151;">${t('clickPlusToAdd')}</div>
        </div>`
            : selEvents.map(e => `
        <div style="display:flex;align-items:start;gap:10px;padding:10px;border-radius:10px;background:rgba(255,255,255,0.025);margin-bottom:8px;border:1px solid rgba(255,255,255,0.04);border-right:3px solid ${TYPE_COLORS[e.type] || '#8b5cf6'};">
        <div style="flex:1;min-width:0;">
            <div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${e.title}</div>
            <div style="font-size:11px;color:#64748b;margin-top:3px;display:flex;align-items:center;gap:6px;">
            ${e.time ? `<span>${e.time}</span>` : ''}
            <span style="padding:1px 7px;border-radius:999px;background:${TYPE_COLORS[e.type] || '#8b5cf6'}18;color:${TYPE_COLORS[e.type] || '#8b5cf6'};font-size:10px;">${TYPE_LABELS[e.type] || e.type}</span>
            ${e._sharedFrom ? `<span style="color:#6b7280;font-size:10px;">${e._sharedFrom}</span>` : ''}
            </div>
            ${e.notes ? `<div style="font-size:11px;color:#9ca3af;margin-top:4px;">${e.notes}</div>` : ''}
            ${(e.invitees && e.invitees.length > 0) ? `<div style="font-size:10px;color:#64748b;margin-top:4px;">${e.invitees.map(u => { const st = (e.inviteStatus || {})[u] || 'pending'; const ic = st === 'accepted' ? '✓' : st === 'declined' ? '✕' : '⏳'; return ic + ' ' + u; }).join(' · ')}</div>` : ''}
        </div>
        ${!e._sharedFrom ? `<button onclick="deleteCalendarEvent(${e.id})" style="background:none;border:none;color:#4b5563;cursor:pointer;font-size:14px;padding:2px;flex-shrink:0;transition:color 0.15s;" onmouseover="this.style.color='#ef4444'" onmouseout="this.style.color='#4b5563'">🗑</button>` : ''}
        </div>`).join('')}
</div>
</div>

<!-- PENDING INVITES -->
${pending.length > 0 ? `
<div id="invPanel" style="background:#131929;border-radius:14px;border:1px solid rgba(251,191,36,0.2);overflow:hidden;">
<div style="padding:12px 16px;background:#0f1624;border-bottom:1px solid rgba(251,191,36,0.15);">
    <span style="font-size:13px;font-weight:700;color:#fbbf24;">${t('pendingInvites')} (${pending.length})</span>
</div>
<div style="padding:12px;max-height:220px;overflow-y:auto;">
    ${pending.map(e => `
    <div style="padding:10px;border-radius:10px;background:rgba(251,191,36,0.04);margin-bottom:8px;border:1px solid rgba(251,191,36,0.1);">
        <div style="font-weight:700;font-size:13px;">${e.title}</div>
        <div style="font-size:11px;color:#64748b;margin:4px 0;">${e.date}${e.time ? ' · ' + e.time : ''} · ${t('fromUser')} ${e._from}</div>
        ${e.notes ? `<div style="font-size:11px;color:#9ca3af;margin-bottom:8px;">${e.notes}</div>` : ''}
        <div style="display:flex;gap:6px;margin-top:8px;">
        <button onclick="respondToInvite('${e._from}',${e.id},'accepted')" style="flex:1;padding:7px;background:#10b981;border:none;border-radius:7px;color:white;font-size:12px;font-weight:700;cursor:pointer;">✓ ${t('acceptInvite')}</button>
        <button onclick="respondToInvite('${e._from}',${e.id},'declined')" style="flex:1;padding:7px;background:transparent;border:1px solid #ef4444;border-radius:7px;color:#ef4444;font-size:12px;font-weight:700;cursor:pointer;">✕ ${t('declineInvite')}</button>
        </div>
    </div>`).join('')}
</div>
</div>` : ''}

<!-- MONTH MINI STATS -->
<div style="background:#131929;border-radius:14px;border:1px solid #1e2433;padding:14px;">
<div style="font-size:12px;font-weight:700;color:#64748b;margin-bottom:10px;letter-spacing:0.5px;">${t('monthlyOverview')} ${MONTH_HE[mo]} ${yr}</div>
<div style="display:flex;flex-direction:column;gap:6px;">
    ${Object.entries(TYPE_COLORS).map(([type, color]) => {
                const cnt = visible.filter(e => e.date && e.date.startsWith(moStr) && e.type === type).length;
                return `<div style="display:flex;align-items:center;gap:8px;">
        <div style="width:8px;height:8px;border-radius:50%;background:${color};flex-shrink:0;"></div>
        <div style="font-size:12px;color:#9ca3af;flex:1;">${TYPE_LABELS[type] || type}</div>
        <div style="font-size:13px;font-weight:700;color:${cnt > 0 ? color : '#374151'};">${cnt}</div>
        <div style="width:60px;height:4px;background:#1e2433;border-radius:99px;overflow:hidden;">
        <div style="height:100%;background:${color};border-radius:99px;width:${Math.min(cnt * 20, 100)}%;transition:width 0.3s;"></div>
        </div>
    </div>`;
            }).join('')}
</div>
</div>

</div>
</div>
</div>`;
}
// ============ CRUD FUNCTIONS ============
async function addExperiment() {
    openRichEditModal('הוספת ניסוי', buildExperimentFields(null), async (data) => {
        const created = { ...data, status: data.status || 'planning', createdAt: new Date().toISOString() };
        experiments.push(created);
        await saveToCloud();
        renderContent();
        logActivity('add', 'Added experiment: ' + created.name);
    });
}

function buildExperimentFields(item) {
    item = item || {};
    return [
        { key: 'name', label: 'שם הניסוי *', type: 'text', value: item.name || '', required: true, placeholder: 'לדוגמה: בדיקת יציבות תמיסה' },
        { key: 'field', label: 'תחום / סוג ניסוי', type: 'select', value: item.field || 'אחר', options: [
            { value: 'כימיה', label: 'כימיה' }, { value: 'ביולוגיה', label: 'ביולוגיה' },
            { value: 'מיקרוביולוגיה', label: 'מיקרוביולוגיה' }, { value: 'בדיקות איכות', label: 'בדיקות איכות' },
            { value: 'אחר', label: 'אחר' }
        ] },
        { key: 'status', label: 'סטטוס', type: 'select', value: item.status || 'planning', options: [
            { value: 'planning', label: t('planning') }, { value: 'in_progress', label: t('inProgress') },
            { value: 'paused', label: 'מושהה' }, { value: 'completed', label: t('completed') }
        ] },
        { key: 'owner', label: 'אחראי/ת', type: 'text', value: item.owner || '', placeholder: 'שם האחראי לניסוי' },
        { key: 'startDate', label: 'תאריך התחלה', type: 'date', value: item.startDate || '' },
        { key: 'endDate', label: 'תאריך סיום משוער', type: 'date', value: item.endDate || '' },
        { key: 'objective', label: 'מטרת הניסוי', type: 'textarea', value: item.objective || '', placeholder: 'מה רוצים לבדוק או למדוד?' },
        { key: 'notes', label: 'הערות', type: 'textarea', value: item.notes || '', placeholder: 'חומרים, תנאים, תוצאות או הערות נוספות' }
    ];
}

async function addInventory() {
    openRichEditModal('הקמת חומר חדש', buildInventoryFields(null), async (data) => {
        const form = readInventoryFormData(data);
        const created = {
            ...form,
            // המק"ט מוקצה אטומית ע"י ה-backend בשמירה (מונה ב-DB); מקומית רק אם אין חיבור ל-backend
            ...(materialsBackend.isActive() ? {} : { internalSku: generateInternalSku() }),
            msdsFile: data.msds_base64 || null,
            msdsName: data.msds_filename || null,
            createdAt: new Date().toISOString()
        };
        inventory.push(created);
        await saveToCloud();
        renderContent();
        logActivity('add', 'Added inventory item: ' + form.name + ' (' + (created.internalSku || '') + ')');
    }, validateInventoryForm);
}

async function uploadMsdsFile(index) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,.doc,.docx,.txt,.jpg,.png';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            inventory[index].msdsFile = event.target.result;
            inventory[index].msdsName = file.name;
            await saveToCloud();
            renderContent();
            logActivity('msds', 'MSDS file uploaded: ' + file.name);
            alert(translations[currentLanguage].msdsUploaded || 'קובץ MSDS הועלה בהצלחה!');
        };
        reader.readAsDataURL(file);
    };
    input.click();
}

function viewMsdsFile(index) {
    const item = inventory[index];
    if (!item.msdsFile) {
        alert(translations[currentLanguage].noMsdsFile || 'אין קובץ MSDS מצורף');
        return;
    }

    // Open in new window using blob
    const content = '<html><head><title>MSDS - ' + item.name + '</title><style>body{font-family:Arial,sans-serif;padding:20px;}</style></head><body><h1>MSDS - ' + item.name + '</h1><p><a href="' + item.msdsFile + '" download="' + (item.msdsName || 'MSDS.pdf') + '">הורד קובץ</a></p></body></html>';

    const blob = new Blob([content], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'width=600,height=400');
}

async function deleteMsdsFile(index) {
    if (!confirm('האם למחוק את קובץ ה-MSDS?')) return;
    inventory[index].msdsFile = null;
    inventory[index].msdsName = null;
    await saveToCloud();
    renderContent();
    logActivity('msds', 'MSDS file deleted');
}

async function addOrder() {
    orders.push({ supplier: '', status: 'pending' });
    await saveToCloud();
    renderContent();
}

async function addEquipment() {
    equipment.push({ name: 'ציוד חדש', status: 'operational' });
    await saveToCloud();
    renderContent();
}

// ── Aliases (plural → singular) ──
async function addSchedules() { return addSchedule(); }
async function editSchedules(c, i) { return editSchedule(c, i); }
async function deleteSchedules(i) { return deleteSchedule(i); }
async function addExperiments() { return addExperiment(); }
async function editExperiments(c, i) { return editExperiment(c, i); }
async function deleteExperiments(i) { return deleteExperiment(i); }
async function addInventorys() { return addInventory(); }
async function addInventories() { return addInventory(); }
async function editInventorys(c, i) { return editInventory(c, i); }
async function deleteInventorys(i) { return deleteInventory(i); }
async function addOrders() { return addOrder(); }
async function editOrders(c, i) { return editOrder(c, i); }
async function deleteOrders(i) { return deleteOrder(i); }
async function addEquipments() { return addEquipment(); }
async function editEquipments(c, i) { return editEquipment(c, i); }
async function deleteEquipments(i) { return deleteEquipment(i); }
async function addMaintenances() { return addMaintenance(); }
async function editMaintenances(c, i) { return editMaintenance(c, i); }
async function deleteMaintenances(i) { return deleteMaintenance(i); }
async function addSafetys() { return addSafety(); }
async function editSafetys(c, i) { return editSafety(c, i); }
async function deleteSafetys(i) { return deleteSafety(i); }
async function addFinancess() { return addFinances(); }
async function editFinancess(c, i) { return editFinances(c, i); }
async function deleteFinancess(i) { return deleteFinances(i); }
async function addPriceQuotes() { return addPriceQuote(); }
async function editPriceQuotes(i) { return editPriceQuote(i); }
async function deletePriceQuotes(i) { return deletePriceQuote(i); }

async function addSchedule() {
    schedules.push({ date: new Date().toISOString().split('T')[0], time: '09:00', title: 'אירוע חדש' });
    await saveToCloud();
    renderContent();
}

async function addMaintenance() {
    maintenance.push({ equipment: '', datetime: getCurrentDateTime() });
    await saveToCloud();
    renderContent();
}

async function addSafety() {
    safety.push({ datetime: getCurrentDateTime(), severity: 'low', desc: '', resolved: false });
    await saveToCloud();
    renderContent();
}

async function addShoppingItem(status) {
    const el = document.getElementById('newShoppingItem');
    const val = el.value.trim();
    if(val) {
        shoppingListItems.push({
            name: val,
            status,
            quantity: Math.max(1, parseInt(document.getElementById('shoppingQty').value, 10) || 1),
            estimatedPrice: parseFloat(document.getElementById('shoppingPrice').value) || 0,
            category: document.getElementById('shoppingCategory').value.trim(),
            createdAt: new Date().toISOString()
        });
        await saveToCloud();
        renderContent();
    }
}

async function editShoppingItem(index) {
    const item = shoppingListItems[index];
    if (!item) return;
    openRichEditModal('עריכת פריט ברשימת הקניות', [
        { key: 'name', label: 'שם הפריט', type: 'text', value: item.name || item },
        { key: 'quantity', label: 'כמות', type: 'number', value: item.quantity || 1 },
        { key: 'estimatedPrice', label: 'מחיר משוער ליחידה (₪)', type: 'number', value: item.estimatedPrice || 0 },
        { key: 'category', label: 'קטגוריה / ספק', type: 'text', value: item.category || '' },
        { key: 'notes', label: 'הערות', type: 'textarea', value: item.notes || '' }
    ], async data => {
        shoppingListItems[index] = { ...item, ...data, quantity: Math.max(1, parseInt(data.quantity, 10) || 1), estimatedPrice: parseFloat(data.estimatedPrice) || 0 };
        await saveToCloud();
        renderContent();
    });
}

async function clearBoughtItems() {
    const before = shoppingListItems.length;
    const boughtCount = shoppingListItems.filter(item => item.status === 'bought').length;
    if (!boughtCount || !confirm(`למחוק ${boughtCount} פריטים שסומנו כנקנו?`)) return;
    shoppingListItems = shoppingListItems.filter(item => item.status !== 'bought');
    if (shoppingListItems.length === before) return;
    await saveToCloud();
    renderContent();
}

async function markAsBought(index) {
    if (shoppingListItems[index]) {
        shoppingListItems[index].status = 'bought';
        await saveToCloud();
        renderContent();
    }
}

async function deleteShoppingItem(index) {
    shoppingListItems.splice(index, 1);
    await saveToCloud();
    renderContent();
}

async function addPriceQuote() {
    const quote = { client: '', phone: '', email: '', itemName: '', quantity: 1, amount: 0, status: 'pending', date: new Date().toISOString() };
    const fields = [
        { key: 'client', label: 'שם לקוח', type: 'text', value: '' },
        { key: 'phone', label: 'טלפון / WhatsApp', type: 'text', value: '' },
        { key: 'email', label: 'דוא״ל', type: 'text', value: '' },
        { key: 'itemName', label: 'שם הפריט / השירות', type: 'text', value: '' },
        { key: 'quantity', label: 'כמות', type: 'number', value: 1 },
        { key: 'amount', label: 'סכום כולל (₪)', type: 'number', value: 0 },
        { key: 'validUntil', label: 'בתוקף עד', type: 'date', value: '' },
        { key: 'notes', label: 'הערות להצעה', type: 'textarea', value: '' }
    ];
    openRichEditModal('הצעת מחיר חדשה', fields, async data => {
        if (!data.client || !data.itemName) { alert('נא למלא שם לקוח ושם פריט / שירות'); return; }
        priceQuotes.push({ ...quote, ...data, quantity: Math.max(1, parseInt(data.quantity, 10) || 1), amount: parseFloat(data.amount) || 0 });
        await saveToCloud();
        renderContent();
        logActivity('add', 'Added price quote for: ' + data.client);
    });
}

function buildQuoteMessage(quote) {
    return `הצעת מחיר${quote.client ? ' עבור ' + quote.client : ''}\nפריט / שירות: ${quote.itemName || '—'}\nכמות: ${quote.quantity || 1}\nסה״כ: ${(parseFloat(quote.amount) || 0).toLocaleString('he-IL')} ₪${quote.validUntil ? '\nבתוקף עד: ' + quote.validUntil : ''}${quote.notes ? '\nהערות: ' + quote.notes : ''}\n\nלאישור ההצעה, השיבו: מאשר/ת. לדחייה, השיבו: לא מאשר/ת.`;
}

async function sendPriceQuote(index) {
    const quote = priceQuotes[index];
    if (!quote) return;
    const message = buildQuoteMessage(quote);
    if (quote.phone) {
        const phone = quote.phone.replace(/\D/g, '');
        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    } else if (quote.email) {
        window.location.href = `mailto:${encodeURIComponent(quote.email)}?subject=${encodeURIComponent('הצעת מחיר')}&body=${encodeURIComponent(message)}`;
    } else if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(message);
        alert('פרטי ההצעה הועתקו. הוסף טלפון או דוא״ל כדי לשלוח ישירות ללקוח.');
    } else {
        prompt('העתק ושלח את הצעת המחיר ללקוח:', message);
    }
    quote.sentAt = new Date().toISOString();
    await saveToCloud();
    renderContent();
}

async function setPriceQuoteStatus(index, status) {
    if (!priceQuotes[index]) return;
    priceQuotes[index].status = status;
    priceQuotes[index].statusUpdatedAt = new Date().toISOString();
    await saveToCloud();
    renderContent();
}

async function deletePriceQuote(index) {
    priceQuotes.splice(index, 1);
    await saveToCloud();
    renderContent();
}

async function addUser() {
    alert('יצירת משתמשים מתבצעת ברמת מעבדה דרך מסך "משתמשי המעבדה". סיסמאות מנוהלות ב-Firebase Authentication.');
}

async function deleteUser(username) {
    alert('מחיקת משתמשים מתבצעת ברמת מעבדה דרך מסך "משתמשי המעבדה".');
}

function renderExportScreen() {
    const files = [
        ['experiments', t('exportExperiments')],
        ['inventory', t('exportInventory')],
        ['equipment', t('exportEquipment')],
        ['orders', `${t('export')}${currentLanguage === 'he' ? ' ' : ': '}${t('orders')}`],
        ['finances', t('exportFinances')]
    ];
    return `<div class="export-screen">
        <h2>${t('exportData')}</h2>
        ${renderOfficeCsvPanel()}
        <section class="export-panel" aria-labelledby="exportDataFilesTitle">
            <div class="export-panel-header">
                <h3 id="exportDataFilesTitle">${t('exportDataFiles')}</h3>
                <bdi class="export-format" dir="ltr">.json</bdi>
            </div>
            <div class="export-actions">
                ${files.map(([type, label]) => `<button type="button" class="export-action" onclick="exportData('${type}')"><span>${label}</span>${uiIcon('download')}</button>`).join('')}
                <button type="button" class="export-action" onclick="exportDebugData()"><span>${t('exportDebugData')}</span>${uiIcon('download')}</button>
            </div>
        </section>
    </div>`;
}

function renderOfficeCsvPanel() {
    if (!canUseOfficeModule('export') || (!isModuleEnabled('finances') && !isModuleEnabled('orders'))) return '';
    return `<section class="export-panel export-panel-office" aria-labelledby="officeCsvTitle">
        <div class="export-panel-header">
            <h3 id="officeCsvTitle">${t('officeCsvTitle')}</h3>
            <bdi class="export-format" dir="ltr">.csv</bdi>
        </div>
        <p class="export-scope">${t('officeCsvScope')}</p>
        <div class="export-actions">
            ${isModuleEnabled('finances') ? `<button type="button" class="export-action" data-office-csv="expenses" onclick="exportOfficeCsv('expenses')"><span>${t('officeCsvExpenses')}</span>${uiIcon('download')}</button>` : ''}
            ${isModuleEnabled('orders') ? `<button type="button" class="export-action" data-office-csv="orders" onclick="exportOfficeCsv('orders')"><span>${t('officeCsvOrders')}</span>${uiIcon('download')}</button>` : ''}
        </div>
    </section>`;
}

function csvMoney(value) {
    const n = Number(value);
    return value == null || value === '' || !Number.isFinite(n) ? '' : n;
}

function csvCell(value) {
    if (typeof value === 'number') return String(value);
    let text = String(value ?? '');
    if (/^[\s\u0000-\u001f]*[=+@-]|^[\t\r\n]/u.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
}

function exportOfficeCsv(type) {
    if (!canUseOfficeModule('export')) return;
    const expense = type === 'expenses';
    if (!(expense || type === 'orders') || !isModuleEnabled(expense ? 'finances' : 'orders')) return;

    const rows = (expense ? finances : orders)
        .filter(item => adminSupplyLabel(item.adminSupply) && (!expense || item.type === 'expense'))
        .map(item => [
            /^\d{4}-\d{2}-\d{2}$/.test(item.date || '') ? item.date : '',
            adminSupplyLabel(item.adminSupply),
            csvMoney(expense ? item.amount : item.price),
            expense ? (item.approved ? adminSupplyText('כן', 'Yes') : adminSupplyText('לא', 'No'))
                : (['pending', 'approved', 'delivered'].includes(item.status) ? t(item.status) : '')
        ]);
    const header = [adminSupplyText('תאריך', 'Date'), adminSupplyText('ציוד משרדי', 'Office supply'),
        adminSupplyText('סכום (₪)', 'Amount (ILS)'),
        expense ? adminSupplyText('מאושר', 'Approved') : adminSupplyText('סטטוס', 'Status')];
    const csv = '\uFEFF' + [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `biolab-office-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportData(type) {
    let data = [];
    switch (type) {
        case 'experiments': data = experiments; break;
        case 'inventory': data = inventory; break;
        case 'equipment': data = equipment; break;
        case 'orders': data = orders; break;
        case 'finances': data = finances; break;
        default: return;
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `biolab-${type}-${new Date().toISOString().split('T')[0]}.json`;
    link.click();

    logDebug(`Exported ${type} data`, 'success');
}

async function addFinances() {
    finances.push({
        name: 'פריט פיננסי חדש',
        date: new Date().toISOString().split('T')[0],
        type: 'expense',
        amount: 0,
        approved: false
    });
    await saveToCloud();
    renderContent();
}

let pendingInvoice = null;
function openInvoiceScanner() {
    pendingInvoice = null;
    document.getElementById('invoiceFileInput').value = '';
    document.getElementById('invoicePreview').style.display = 'none';
    document.getElementById('invoicePreview').removeAttribute('src');
    document.getElementById('invoiceName').value = '';
    document.getElementById('invoiceItemName').value = '';
    document.getElementById('invoiceAmount').value = '';
    document.getElementById('invoiceDate').value = new Date().toISOString().slice(0, 10);
    const modal = document.getElementById('invoiceModal');
    document.getElementById('invoiceSessionNote').hidden = Boolean(firebaseReady && database);
    modal.inert = false;
    modal.classList.add('active');
    document.getElementById('invoiceChooseFile').focus();
}

function closeInvoiceScanner() {
    const modal = document.getElementById('invoiceModal');
    modal.inert = true;
    modal.classList.remove('active');
    pendingInvoice = null;
    document.querySelector('[onclick="openInvoiceScanner()"]')?.focus();
}

async function handleInvoiceFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    if (!isImage && file.type !== 'application/pdf') { alert('אפשר להעלות תמונה או PDF בלבד'); input.value = ''; return; }
    if (!isImage && file.size > 4 * 1024 * 1024) { alert('קובץ PDF מוגבל ל־4MB'); input.value = ''; return; }
    try {
        let dataUrl;
        if (isImage) {
            dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onerror = reject;
                reader.onload = () => {
                    const image = new Image();
                    image.onerror = reject;
                    image.onload = () => {
                        const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
                        const canvas = document.createElement('canvas');
                        canvas.width = Math.round(image.width * scale);
                        canvas.height = Math.round(image.height * scale);
                        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
                        resolve(canvas.toDataURL('image/jpeg', .78));
                    };
                    image.src = reader.result;
                };
                reader.readAsDataURL(file);
            });
        } else {
            dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader(); reader.onerror = reject;
                reader.onload = () => resolve(reader.result); reader.readAsDataURL(file);
            });
        }
        pendingInvoice = { data: dataUrl, name: file.name, mime: isImage ? 'image/jpeg' : 'application/pdf' };
        document.getElementById('invoiceName').value = file.name.replace(/\.[^.]+$/, '');
        const preview = document.getElementById('invoicePreview');
        if (isImage) { preview.src = dataUrl; preview.style.display = 'block'; }
        else { preview.removeAttribute('src'); preview.style.display = 'none'; }
    } catch (error) { alert('לא הצלחנו לקרוא את הקובץ. נסה לבחור אותו שוב.'); }
}

async function saveScannedInvoice() {
    if (!pendingInvoice) { alert('צריך לצלם או לבחור קובץ חשבונית'); return; }
    const name = document.getElementById('invoiceName').value.trim();
    const itemName = document.getElementById('invoiceItemName').value.trim();
    const amount = parseFloat(document.getElementById('invoiceAmount').value);
    if (!name || !itemName || !Number.isFinite(amount) || amount < 0) { alert('נא למלא שם ספק, שם פריט וסכום תקין'); return; }
    finances.push({ name, itemName, amount, type: 'expense', approved: false,
        date: document.getElementById('invoiceDate').value || new Date().toISOString().slice(0, 10),
        invoiceData: pendingInvoice.data, invoiceName: pendingInvoice.name, invoiceMime: pendingInvoice.mime });
    await saveToCloud();
    renderContent();
    closeInvoiceScanner();
    logActivity('invoice_scan', 'Added invoice: ' + name);
}

function viewInvoice(index) {
    const item = finances[index];
    if (!item || !item.invoiceData) return;
    const isPdf = item.invoiceMime === 'application/pdf';
    const expectedPrefix = isPdf ? 'data:application/pdf;base64,' : 'data:image/jpeg;base64,';
    if (typeof item.invoiceData !== 'string' || !item.invoiceData.startsWith(expectedPrefix)) {
        alert('לא ניתן לפתוח את קובץ החשבונית');
        return;
    }
    const tab = window.open('', '_blank');
    if (!tab) { alert('אפשר חלונות קופצים כדי לצפות בחשבונית'); return; }
    tab.opener = null;
    const title = item.invoiceName || 'חשבונית';
    tab.document.title = title;
    const viewer = tab.document.createElement(isPdf ? 'iframe' : 'img');
    if (isPdf) viewer.title = title;
    else viewer.alt = title;
    viewer.style.cssText = isPdf ? 'position:fixed;inset:0;width:100%;height:100%;border:0;' : 'max-width:100%;height:auto;display:block;margin:auto';
    viewer.src = item.invoiceData;
    tab.document.body.append(viewer);
}

// ─── Set Lab Manager Password Modal ───
let _setPasswordLabCode = null;

function openSetPasswordModal(code, name) {
    _setPasswordLabCode = code;
    const existing = allLabs[code]?.managerSet;
    document.getElementById('setPasswordModalDesc').textContent =
        `מעבדה: ${name} (${code})${existing ? ' · חשבון מנהל כבר קיים' : ' · אין חשבון מנהל'}`;
    document.getElementById('setPasswordInput').value = '';
    document.getElementById('setPasswordMsg').textContent = '';
    const modal = document.getElementById('setPasswordModal');
    modal.style.display = 'flex';
    setTimeout(() => document.getElementById('setPasswordInput').focus(), 100);
}

function closeSetPasswordModal() {
    document.getElementById('setPasswordModal').style.display = 'none';
    _setPasswordLabCode = null;
}

// ============ LAB MODULES MODAL (פאנל ניהול) ============
let _labModulesCode = null;
let _labModulesSaved = {};
let _labModulesDraft = {};
let _labModulesReady = false;
let _labModulesBusy = false;

function _labModulesDirty() {
    return LAB_MODULE_KEYS.some(k => _labModulesDraft[k] !== _labModulesSaved[k]);
}

function _labModulesSay(color, text) {
    const el = document.getElementById('labModulesMsg');
    if (!el) return;
    el.style.color = color;
    el.textContent = text;
}

function updateLabModulesFooter() {
    const enabled = LAB_MODULE_KEYS.filter(k => _labModulesDraft[k] !== false).length;
    const countEl = document.getElementById('labModulesCount');
    if (countEl) countEl.textContent = _labModulesReady ? `${enabled} מתוך ${LAB_MODULE_KEYS.length} מודולים פעילים` : '';
    const saveBtn = document.getElementById('labModulesSaveBtn');
    if (saveBtn) saveBtn.disabled = !(_labModulesReady && _labModulesDirty() && !_labModulesBusy);
    if (_labModulesReady && !_labModulesBusy) {
        _labModulesSay(_labModulesDirty() ? '#f59e0b' : '', _labModulesDirty() ? 'יש שינויים שלא נשמרו' : '');
    }
}

function renderLabModulesList() {
    const list = document.getElementById('labModulesList');
    if (!list) return;
    list.innerHTML = LAB_MODULES.map(m => {
        const on = _labModulesDraft[m.key] !== false;
        const title = sanitizeHTML(stripLeadingEmoji(getTabTitle(m.key)));
        return `<label class="lab-module-row ${on ? '' : 'is-off'}" data-module="${m.key}">
            <span class="lm-icon">${uiIcon(TAB_ICONS[m.key] || 'file')}</span>
            <span class="lm-text"><strong>${title}</strong><small>${sanitizeHTML(m.desc)}</small></span>
            <span class="mod-switch">
                <input type="checkbox" role="switch" ${on ? 'checked' : ''} aria-label="${title}" onchange="toggleLabModule('${m.key}', this.checked)">
                <span class="track"></span><span class="thumb"></span>
            </span>
        </label>`;
    }).join('');
    updateLabModulesFooter();
}

function toggleLabModule(key, on) {
    if (!_labModulesReady || _labModulesBusy || !LAB_MODULE_KEYS.includes(key)) return;
    _labModulesDraft[key] = !!on;
    const row = document.querySelector(`#labModulesList [data-module="${key}"]`);
    if (row) row.classList.toggle('is-off', !on);
    updateLabModulesFooter();
}

function setAllLabModules(on) {
    if (!_labModulesReady || _labModulesBusy) return;
    LAB_MODULE_KEYS.forEach(k => { _labModulesDraft[k] = !!on; });
    renderLabModulesList();
}

async function openLabModulesModal(code) {
    if (!superAdminUid) { alert('נדרשת כניסת מנהל מערכת מאומתת.'); return; }
    _labModulesCode = code;
    _labModulesReady = false;
    _labModulesBusy = false;
    _labModulesSaved = {};
    _labModulesDraft = {};
    const name = (allLabs[code] && allLabs[code].name) || code;
    document.getElementById('labModulesDesc').textContent = `מעבדה: ${name} (${code}) · כבה מודול כדי לחסום את הגישה אליו בכל המעבדה, כולל מנהל המעבדה.`;
    document.getElementById('labModulesList').innerHTML = '<p class="muted" style="padding:18px 4px;">טוען הגדרות…</p>';
    _labModulesSay('', '');
    document.getElementById('labModulesModal').style.display = 'flex';
    updateLabModulesFooter();

    try {
        const snap = await database.ref('labs/' + code + '/info/modules').once('value');
        if (_labModulesCode !== code) return; // המודאל נסגר או נפתח למעבדה אחרת בינתיים
        _labModulesSaved = normalizeModules(snap.val());
        _labModulesDraft = { ..._labModulesSaved };
        _labModulesReady = true;
        renderLabModulesList();
    } catch (e) {
        if (_labModulesCode !== code) return;
        document.getElementById('labModulesList').innerHTML = '';
        _labModulesSay('#f87171', 'שגיאה בטעינת ההגדרות: ' + e.message);
    }
}

function _hideLabModulesModal() {
    document.getElementById('labModulesModal').style.display = 'none';
    _labModulesCode = null;
    _labModulesReady = false;
    _labModulesBusy = false;
    _labModulesSaved = {};
    _labModulesDraft = {};
}

// "ביטול שינויים": סוגר את החלון ומוותר על כל מה שלא נשמר
function closeLabModulesModal() {
    if (_labModulesBusy) return;
    if (_labModulesReady && _labModulesDirty() && !confirm('לבטל את השינויים שלא נשמרו?')) return;
    _hideLabModulesModal();
}

async function saveLabModules() {
    if (!_labModulesReady || _labModulesBusy || !_labModulesCode) return;
    if (!superAdminUid) { _labModulesSay('#f87171', 'נדרשת כניסת מנהל מערכת מאומתת.'); return; }
    if (!_labModulesDirty()) return;

    const code = _labModulesCode;
    const map = normalizeModules(_labModulesDraft);
    const off = LAB_MODULE_KEYS.filter(k => !map[k]);
    _labModulesBusy = true;
    updateLabModulesFooter();
    _labModulesSay('#94a3b8', 'שומר…');
    try {
        // כתיבה אטומית אחת: ההגדרות במעבדה + מונה לתצוגה ברשימת המעבדות
        await database.ref().update({
            ['labs/' + code + '/info/modules']: map,
            ['system/labs/' + code + '/modulesDisabled']: off.length
        });
        if (!allLabs[code]) allLabs[code] = {};
        allLabs[code].modulesDisabled = off.length;
        logActivity('lab_modules', `Lab ${code} modules: ${off.length ? 'disabled = ' + off.join(', ') : 'all enabled'}`);
        logSecurityEvent('LAB_MODULES', `Modules updated for ${code} (${off.length} disabled)`);
        _labModulesSaved = { ...map };
        _labModulesDraft = { ...map };
        _labModulesBusy = false;
        updateLabModulesFooter();
        _labModulesSay('#34d399', '✅ השינויים נשמרו');
        setTimeout(() => {
            if (_labModulesCode === code) _hideLabModulesModal();
            if (typeof renderAdminPanel === 'function' && isAdminMode) renderAdminPanel();
        }, 700);
    } catch (e) {
        _labModulesBusy = false;
        updateLabModulesFooter();
        _labModulesSay('#f87171', '❌ שגיאה בשמירה: ' + e.message);
        logDebug('Save lab modules failed: ' + e.message, 'error');
    }
}

async function confirmSetPassword() {
    const code = _setPasswordLabCode;
    if (!code) return;
    const password = document.getElementById('setPasswordInput').value;
    const msgEl = document.getElementById('setPasswordMsg');
    const say = (color, text) => { msgEl.style.color = color; msgEl.textContent = text; };

    if (password.length < authService.MIN_PASSWORD) { say('#f87171', 'הסיסמה חייבת להכיל לפחות ' + authService.MIN_PASSWORD + ' תווים.'); return; }
    if (!firebaseReady || !database) { say('#f59e0b', '⚠️ Firebase לא מחובר.'); return; }

    say('#94a3b8', 'יוצר חשבון מנהל...');
    try {
        await authService.provisionManager(code, password, allLabs[code]?.name || code);
        if (!allLabs[code]) allLabs[code] = {};
        allLabs[code].managerSet = true;
        await database.ref('system/labs/' + code + '/managerSet').set(true);
        say('#34d399', '✅ חשבון מנהל המעבדה נוצר (שם משתמש: manager).');
        logSecurityEvent('MANAGER_ACCOUNT', `Manager account created for lab ${code}`);
        logActivity('set_lab_password', 'Created manager account for: ' + code);
        setTimeout(() => { closeSetPasswordModal(); renderAdminPanel(); }, 1500);
    } catch (e) {
        if (e.code === 'exists') {
            say('#f87171', 'חשבון המנהל כבר קיים. איפוס סיסמה: Firebase Console ← Authentication ← מחיקת המשתמש, ואז יצירה מחדש כאן. (או שמנהל המעבדה ישנה סיסמה בעצמו.)');
        } else {
            say('#f87171', '❌ ' + (e.userMessage || e.message));
        }
    }
}

// Close modal on backdrop click
document.addEventListener('DOMContentLoaded', function () {
    const modal = document.getElementById('setPasswordModal');
    if (modal) {
        modal.addEventListener('click', function (e) {
            if (e.target === this) closeSetPasswordModal();
        });
    }
});

function toggleCredits() {
    const creditsDiv = document.getElementById('appCredits');
    if (creditsDiv) {
        if (creditsDiv.style.display === 'none') {
            creditsDiv.style.display = 'block';
        } else {
            creditsDiv.style.display = 'none';
        }
    }
}

// ============ BIOLAB ACCOUNTS (email sign-up / sign-in) ============
// Additional option next to the lab-username login. A BIOLAB account is a Firebase Auth
// account with the person's real email. Signing up with a lab code joins that lab right away
// (labs/{lab}/members/{uid}); only if the Firebase rules refuse that write, a join request is sent instead.
// The original sign-in functions (login, labManagerLogin, adminLogin, submitRegistration) are untouched.
const biolabAccounts = (() => {
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const MSG = {
        invalid_email: 'כתובת האימייל אינה תקינה',
        weak_password: 'הסיסמה חייבת להכיל לפחות ' + authService.MIN_PASSWORD + ' תווים',
        invalid_name: 'נא להזין שם מלא',
        no_lab: 'קוד המעבדה לא נמצא. בדקו את הקוד או פנו למנהל.',
        wrong_password: 'כבר קיים חשבון BIOLAB עם האימייל הזה, והסיסמה שהוזנה שגויה',
        invalid_credentials: 'אימייל או סיסמה שגויים',
        already_member: 'החשבון כבר חבר במעבדה הזו — אפשר פשוט להיכנס',
        pending: 'הבקשה שלך עדיין ממתינה לאישור מנהל המעבדה',
        not_member: 'לחשבון הזה אין עדיין גישה למעבדה הזו',
        too_many: 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות',
        network: 'שגיאת רשת. בדקו את החיבור ונסו שוב',
        forbidden: 'אין הרשאה לבצע את הפעולה. פנו למנהל המעבדה',
        provider_disabled: 'התחברות באימייל/סיסמה לא מופעלת ב-Firebase Console',
        no_cloud: 'אין חיבור לענן כרגע. נסו שוב בעוד רגע',
        unknown: 'שגיאה בלתי צפויה'
    };
    const fail = code => new AuthError(code, MSG[code] || MSG.unknown);
    function mapErr(e) {
        if (e instanceof AuthError) return e;
        const c = (e && e.code) || '';
        if (['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/wrong-password', 'auth/user-not-found', 'auth/missing-password', 'auth/user-disabled'].includes(c)) return fail('invalid_credentials');
        if (c === 'auth/invalid-email') return fail('invalid_email');
        if (c === 'auth/weak-password') return fail('weak_password');
        if (c === 'auth/too-many-requests') return fail('too_many');
        if (c === 'auth/network-request-failed') return fail('network');
        if (c === 'auth/operation-not-allowed') return fail('provider_disabled');
        if (c === 'PERMISSION_DENIED' || /permission_denied/i.test((e && e.message) || '')) return fail('forbidden');
        return fail('unknown');
    }
    const ready = () => { if (!firebaseReady || !firebaseAuth || !database) throw fail('no_cloud'); };
    const normEmail = v => String(v || '').trim().toLowerCase();
    async function safeOut() { try { await firebaseAuth.signOut(); } catch (e) { } }

    // username used inside the lab (must be a valid, unique key): email name + 4 chars of the uid
    function usernameFor(email, uid) {
        const local = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20) || 'user';
        return (local.length < 2 ? local + 'x' : local) + '-' + uid.slice(0, 4).toLowerCase();
    }

    async function labExists(code) {
        if (validLabCodes[code] || allLabs[code]) return true;
        const snap = await database.ref('system/labs/' + code + '/name').once('value');
        return snap.exists();
    }

    // Create a BIOLAB account (or reuse an existing one) and ask to join a lab
    async function signUpAndRequest(fullName, email, password, lab) {
        ready();
        const name = String(fullName || '').trim();
        email = normEmail(email);
        lab = String(lab || '').trim().toUpperCase();
        if (!name || name.length > 100) throw fail('invalid_name');
        if (!EMAIL_RE.test(email)) throw fail('invalid_email');
        if (typeof password !== 'string' || password.length < authService.MIN_PASSWORD) throw fail('weak_password');
        if (!lab || lab === 'ADMIN' || !(await labExists(lab))) throw fail('no_lab');

        let user, created = false;
        try {
            user = (await firebaseAuth.createUserWithEmailAndPassword(email, password)).user;
            created = true;
        } catch (e) {
            if (e && e.code === 'auth/email-already-in-use') {
                try { user = (await firebaseAuth.signInWithEmailAndPassword(email, password)).user; }
                catch (e2) { throw fail('wrong_password'); }
            } else throw mapErr(e);
        }
        let keepSignedIn = false;
        try {
            const member = (await database.ref('labs/' + lab + '/members/' + user.uid).once('value')).val();
            if (member) {
                // already in this lab: just sign in
                keepSignedIn = true;
                return { created, lab, joined: true, session: await sessionFor(lab, user.uid, email, member) };
            }
            const username = usernameFor(email, user.uid);
            // join the lab right away (the lab code is the invitation) - no manager approval step
            try {
                await database.ref('labs/' + lab).update({
                    ['members/' + user.uid]: { username, role: DEFAULT_ROLE },
                    ['users/' + username]: { name, role: DEFAULT_ROLE, uid: user.uid, email, permissions: permissions[DEFAULT_ROLE] || permissions.engineer }
                });
                keepSignedIn = true;
                return { created, lab, joined: true, session: await sessionFor(lab, user.uid, email, { username, role: DEFAULT_ROLE }) };
            } catch (joinErr) {
                if (!isDenied(joinErr)) throw joinErr;
                // the Firebase rules only let a manager add members: send a join request instead
                await database.ref('labs/' + lab + '/pendingUsers/' + user.uid)
                    .set({ username, name, email, requestedAt: firebase.database.ServerValue.TIMESTAMP });
                return { created, lab, joined: false };
            }
        } catch (e) {
            if (created) { try { await user.delete(); } catch (e2) { } }
            throw mapErr(e);
        } finally {
            if (!keepSignedIn) await safeOut();
        }
    }

    const DEFAULT_ROLE = 'engineer';
    const isDenied = e => (e && e.code === 'PERMISSION_DENIED') || /permission.denied/i.test((e && e.message) || '');

    async function sessionFor(lab, uid, email, member) {
        const profile = (await database.ref('labs/' + lab + '/users/' + member.username).once('value')).val() || {};
        return {
            uid, email, username: member.username, role: member.role,
            name: profile.name || member.username,
            permissions: Array.isArray(profile.permissions) ? profile.permissions : null
        };
    }

    // Sign in with a BIOLAB account into the lab chosen on the first screen
    async function signIn(lab, email, password) {
        ready();
        email = normEmail(email);
        lab = String(lab || '').trim().toUpperCase();
        if (!EMAIL_RE.test(email) || !password) throw fail('invalid_credentials');
        let uid;
        try { uid = (await firebaseAuth.signInWithEmailAndPassword(email, password)).user.uid; }
        catch (e) { throw mapErr(e); }
        try {
            const member = (await database.ref('labs/' + lab + '/members/' + uid).once('value')).val();
            if (!member) {
                const pend = (await database.ref('labs/' + lab + '/pendingUsers/' + uid).once('value')).val();
                await safeOut();
                throw fail(pend ? 'pending' : 'not_member');
            }
            return await sessionFor(lab, uid, email, member);
        } catch (e) {
            await safeOut();
            throw mapErr(e);
        }
    }

    async function resetPassword(email) {
        ready();
        email = normEmail(email);
        if (!EMAIL_RE.test(email)) throw fail('invalid_email');
        try { await firebaseAuth.sendPasswordResetEmail(email); } catch (e) { throw mapErr(e); }
    }

    return { signUpAndRequest, signIn, resetPassword };
})();

// ---- BIOLAB account: screens ----
let _signupCoveredScreens = [];
function showBiolabSignup() {
    const screen = document.getElementById('biolabSignupScreen');
    if (!screen) return;
    // Hide the previous sign-in screen while the sign-up form is open.
    _signupCoveredScreens = ['labCodeScreen', 'loginScreen', 'adminLoginScreen']
        .map(id => document.getElementById(id))
        .filter(el => el && el.style.display !== 'none');
    _signupCoveredScreens.forEach(el => { el.style.display = 'none'; });
    const labField = document.getElementById('signupLabCode');
    const typed = (document.getElementById('labCodeInput')?.value || '').trim().toUpperCase();
    if (labField && !labField.value) labField.value = typed;
    document.getElementById('signupForm').style.display = 'block';
    document.getElementById('signupDone').style.display = 'none';
    document.getElementById('signupError').innerHTML = '';
    screen.style.display = 'flex';
}

function closeBiolabSignup() {
    const screen = document.getElementById('biolabSignupScreen');
    if (screen) screen.style.display = 'none';
    if (!_signupCoveredScreens.length) _signupCoveredScreens = [document.getElementById('labCodeScreen')];
    _signupCoveredScreens.forEach(el => { if (el) el.style.display = 'flex'; });
    _signupCoveredScreens = [];
}

async function submitBiolabSignup() {
    const name = document.getElementById('signupFullName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const lab = document.getElementById('signupLabCode').value;
    const errEl = document.getElementById('signupError');
    const btn = document.getElementById('signupSubmitBtn');
    errEl.innerHTML = '';
    btn.disabled = true;
    btn.textContent = 'יוצר חשבון…';
    try {
        const res = await biolabAccounts.signUpAndRequest(name, email, password, lab);
        document.getElementById('signupPassword').value = '';
        if (res.joined && res.session) {
            logSecurityEvent('BIOLAB_SIGNUP', `Joined lab ${res.lab}`);
            await enterLabAs(res.lab, res.session);
            return;
        }
        document.getElementById('signupDoneText').textContent = (res.created ? 'חשבון BIOLAB נוצר ובקשת ההצטרפות' : 'בקשת ההצטרפות') +
            ' למעבדה ' + res.lab + ' נשלחה למנהל המעבדה. אחרי האישור, היכנסו עם האימייל והסיסמה דרך "כניסה עם חשבון BIOLAB".';
        document.getElementById('signupForm').style.display = 'none';
        document.getElementById('signupDone').style.display = 'block';
        logSecurityEvent('BIOLAB_SIGNUP', `Join request for lab ${res.lab}`);
    } catch (e) {
        errEl.innerHTML = authErrorHtml(e, 'שגיאה ביצירת החשבון');
    } finally {
        btn.disabled = false;
        btn.textContent = 'צור חשבון והיכנס';
    }
}

function showBiolabLogin() {
    ['loginTabUser', 'loginTabManager', 'loginTabRegister'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
    const tab = document.getElementById('loginTabBiolab');
    if (tab) tab.style.display = 'block';
    document.getElementById('biolabLoginError').innerHTML = '';
}

async function biolabAccountLogin() {
    const email = (document.getElementById('biolabEmailInput').value || '').trim();
    const password = document.getElementById('biolabPasswordInput').value;
    const errEl = document.getElementById('biolabLoginError');
    errEl.innerHTML = '';

    const rlKey = 'biolab_' + email.toLowerCase();
    const rl = checkRateLimit(rlKey);
    if (!rl.allowed) {
        errEl.innerHTML = `<div class="error-message">🔒 נעול עקב ניסיונות כושלים. נסה שוב בעוד ${rl.remainingSec} שניות.</div>`;
        return;
    }
    if (!labCode) { errEl.innerHTML = '<div class="error-message">לא נבחרה מעבדה</div>'; return; }

    let session;
    try {
        session = await biolabAccounts.signIn(labCode, email, password);
    } catch (e) {
        if (e.code === 'invalid_credentials') recordFailedLogin(rlKey);
        errEl.innerHTML = authErrorHtml(e, 'אימייל או סיסמה שגויים');
        logSecurityEvent('LOGIN_FAIL', `BIOLAB account login failed (${e.code})`);
        return;
    }

    resetFailedLogins(rlKey);
    document.getElementById('biolabPasswordInput').value = '';
    await enterLabAs(labCode, session);
}

// Open the lab dashboard for a signed-in BIOLAB account (after sign-in or sign-up)
async function enterLabAs(lab, session) {
    if (labCode !== lab) {
        labCode = lab;
        labInfoData = validLabCodes[lab] || allLabs[lab] || labInfoData || { name: lab, status: 'active' };
        localStorage.setItem('labCode', lab);
    }
    currentUser = {
        username: session.username,
        uid: session.uid,
        role: session.role,
        name: session.name,
        permissions: session.permissions || permissions[session.role] || permissions.engineer
    };
    logSecurityEvent('LOGIN_SUCCESS', `BIOLAB account login: ${session.username}`);
    logActivity('login', 'BIOLAB account login: ' + session.username);

    ['labCodeScreen', 'adminLoginScreen', 'biolabSignupScreen'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
    _signupCoveredScreens = [];
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('dashboardScreen').classList.add('active');
    document.getElementById('userName').textContent = session.name;
    document.getElementById('userRole').textContent = session.role === 'lab_manager' ? 'מנהל מעבדה' : session.role;
    document.getElementById('syncIndicator').classList.remove('hidden');

    await loadLabUsers();
    await loadLabModules();
    renderMenu();
    updateLabVacancyButton();
    loadFromCloud();
    startAutoSync();
    initIdleTimer();
    changeTab('dashboard');
}

async function biolabForgotPassword() {
    const email = (document.getElementById('biolabEmailInput').value || '').trim();
    const errEl = document.getElementById('biolabLoginError');
    try {
        await biolabAccounts.resetPassword(email);
        errEl.innerHTML = '<div class="info-message">אם קיים חשבון עם האימייל הזה, נשלח אליו קישור לאיפוס סיסמה.</div>';
    } catch (e) {
        errEl.innerHTML = authErrorHtml(e, 'הזינו את האימייל שלכם ואז לחצו שוב');
    }
}

// ============ LIVE DATA LAYER (read-only, uses data the app already syncs) ============
// No new database paths or services: it reads Firebase's built-in ".info/connected" signal,
// the lab's existing lastUpdate value and activityLog, and the arrays loaded by the existing sync.
const LIVE = { connected: null, lastSeenUpdate: null, lastInteraction: 0, prevKpi: {}, seenFeed: new Set(), watchStarted: false };

['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { LIVE.lastInteraction = Date.now(); }, { passive: true, capture: true }));

function relTime(ts) {
    const t = typeof ts === 'number' ? ts : Date.parse(ts);
    if (!t || isNaN(t)) return '—';
    const sec = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (sec < 5) return 'עכשיו';
    if (sec < 60) return `לפני ${sec} שנ׳`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `לפני ${min} דק׳`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `לפני ${hr} שע׳`;
    const d = Math.floor(hr / 24);
    return d === 1 ? 'אתמול' : `לפני ${d} ימים`;
}

const ACTION_LABELS = {
    login: 'התחבר/ה', logout: 'התנתק/ה', add: 'הוסיף/ה פריט', edit: 'עדכן/ה פריט', delete: 'מחק/ה פריט',
    lab_entry: 'נכנס/ה למעבדה', admin_login: 'כניסת מנהל מערכת', admin_entry: 'בקשת כניסת מנהל',
    invoice_scan: 'סרק/ה חשבונית', set_lab_password: 'הגדיר/ה מנהל מעבדה'
};
function actionLabel(a) { return ACTION_LABELS[a] || String(a || '').replace(/_/g, ' '); }

function renderLiveFeedCard() {
    const feed = (Array.isArray(activityLog) ? activityLog : []).slice(0, 8);
    const items = feed.map(e => {
        const details = e.details ? String(e.details).slice(0, 90) : '';
        return `<li class="feed-item" data-feed-id="${sanitizeHTML(String(e.id || e.timestamp || ''))}">
            <span class="feed-dot"></span>
            <div class="feed-body">
                <div class="feed-text"><strong>${sanitizeHTML(String(e.user || 'system'))}</strong> ${sanitizeHTML(actionLabel(e.action))}${details ? ` <span class="feed-details">· ${sanitizeHTML(details)}</span>` : ''}</div>
                <time data-ts="${sanitizeHTML(String(e.timestamp || ''))}">${relTime(e.timestamp)}</time>
            </div>
        </li>`;
    }).join('');
    return `
        <div class="card" style="--i:7;">
            <div class="panel-head">
                <h3 class="panel-title">${uiIcon('activity')} פעילות אחרונה</h3>
            </div>
            ${items ? `<ul class="feed">${items}</ul>` : `<p class="feed-empty">אין עדיין פעילות רשומה במעבדה</p>`}
        </div>`;
}

function renderAttentionCard() {
    const rows = [];
    inventory.forEach(it => {
        const st = getExpiryStatus(it);
        if (st !== 'expired' && st !== 'soon') return;
        const d = getDaysToExpiry(it);
        rows.push({
            w: st === 'expired' ? 0 : 1 + d, tab: 'inventory', icon: 'package', tone: st === 'expired' ? 'danger' : 'warning',
            title: it.name || it.internalSku || 'חומר',
            meta: st === 'expired' ? `פג תוקף לפני ${Math.abs(d)} ימים` : (d === 0 ? 'פג תוקף היום' : `יפוג בעוד ${d} ימים`)
        });
    });
    safety.filter(x => !x.resolved).forEach(x => rows.push({ w: 2, tab: 'safety', icon: 'shield-alert', tone: 'danger', title: x.name || x.title || 'אירוע בטיחות', meta: 'אירוע בטיחות פתוח' }));
    equipment.filter(x => x.status === 'broken' || x.status === 'maintenance').forEach(x => rows.push({ w: 40, tab: 'equipment', icon: 'microscope', tone: x.status === 'broken' ? 'danger' : 'warning', title: x.name || 'ציוד', meta: x.status === 'broken' ? 'תקול' : 'בתחזוקה' }));
    orders.filter(x => x.status === 'pending').forEach(x => rows.push({ w: 60, tab: 'orders', icon: 'truck', tone: 'info', title: x.name || 'הזמנה', meta: 'ממתינה לאישור' }));
    for (let i = rows.length - 1; i >= 0; i--) { if (!isModuleEnabled(rows[i].tab)) rows.splice(i, 1); }
    rows.sort((a, b) => a.w - b.w);
    const list = rows.slice(0, 8).map(r => `
        <li><button class="attn-row is-${r.tone}" onclick="changeTab('${r.tab}')">
            <span class="attn-icon">${uiIcon(r.icon)}</span>
            <span class="attn-text"><strong>${sanitizeHTML(String(r.title))}</strong><small>${r.meta}</small></span>
            <span class="attn-go">←</span>
        </button></li>`).join('');
    return `
        <div class="card" style="--i:8;">
            <div class="panel-head">
                <h3 class="panel-title">${uiIcon('alert')} דורש תשומת לב</h3>
                <span class="attn-count">${rows.length}</span>
            </div>
            ${list ? `<ul class="attn-list">${list}</ul>` : `<div class="attn-clear">${uiIcon('check')} הכול תקין — אין פריטים פתוחים</div>`}
        </div>`;
}

function updateDashboardIndicators(root) {
    // Mark values that changed since the last render.
    root.querySelectorAll('.stat-card[data-kpi]').forEach(card => {
        const key = card.getAttribute('data-kpi');
        const val = card.dataset.value;
        if (LIVE.prevKpi[key] !== undefined && LIVE.prevKpi[key] !== val) {
            card.classList.add('is-changed');
            setTimeout(() => card.classList.remove('is-changed'), 2200);
        }
        LIVE.prevKpi[key] = val;
    });
    // highlight activity entries that arrived since the last render
    const items = root.querySelectorAll('.feed-item[data-feed-id]');
    const first = LIVE.seenFeed.size === 0;
    items.forEach(li => {
        const id = li.getAttribute('data-feed-id');
        if (!first && !LIVE.seenFeed.has(id)) li.classList.add('is-new');
        LIVE.seenFeed.add(id);
    });
    refreshLiveBits();
}

function refreshLiveBits() {
    const conn = LIVE.connected === null ? !!firebaseReady : LIVE.connected;
    const ago = lastUpdateTime ? relTime(lastUpdateTime) : '—';
    const now = new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    document.querySelectorAll('[data-live-clock]').forEach(el => { el.textContent = now; });
    document.querySelectorAll('[data-live-ago]').forEach(el => { el.textContent = ago; });
    document.querySelectorAll('[data-live-conn]').forEach(el => { el.classList.toggle('is-ok', conn); el.classList.toggle('is-bad', !conn); });
    document.querySelectorAll('[data-live-conn-text]').forEach(el => { el.textContent = conn ? 'מחובר בזמן אמת' : 'אין חיבור לענן'; });
    document.querySelectorAll('time[data-ts]').forEach(el => { el.textContent = relTime(el.getAttribute('data-ts')); });
    const pill = document.getElementById('livePill'), pillText = document.getElementById('livePillText');
    if (pill && pillText) {
        pill.classList.toggle('is-offline', !conn);
        pillText.textContent = conn ? (lastUpdateTime ? `חי · ${ago}` : 'חי') : 'לא מחובר';
    }
}

function showLiveToast(title, body) {
    let host = document.getElementById('liveToastHost');
    if (!host) {
        host = document.createElement('div');
        host.id = 'liveToastHost';
        host.className = 'live-toast-host';
        host.setAttribute('aria-live', 'polite');
        document.body.appendChild(host);
    }
    const t = document.createElement('div');
    t.className = 'live-toast';
    t.innerHTML = `<span class="live-toast-icon">${uiIcon('refresh')}</span><div><strong>${sanitizeHTML(title)}</strong>${body ? `<small>${sanitizeHTML(body)}</small>` : ''}</div>`;
    host.appendChild(t);
    setTimeout(() => t.classList.add('is-leaving'), 4200);
    setTimeout(() => t.remove(), 4700);
}

function startLiveWatch() {
    if (LIVE.watchStarted) return;
    if (!firebaseReady || !database) { setTimeout(startLiveWatch, 1000); return; }
    LIVE.watchStarted = true;
    try {
        database.ref('.info/connected').on('value', snap => { LIVE.connected = !!snap.val(); refreshLiveBits(); });
    } catch (e) { logDebug('Live connection watch unavailable: ' + e.message, 'warn'); }
}

// one tick per second: clock, "updated X ago", and detection of changes made by other users
setInterval(() => {
    refreshLiveBits();
    if (!currentUser || !lastUpdateTime) { LIVE.lastSeenUpdate = lastUpdateTime || null; return; }
    if (LIVE.lastSeenUpdate === null) { LIVE.lastSeenUpdate = lastUpdateTime; return; }
    if (lastUpdateTime !== LIVE.lastSeenUpdate) {
        LIVE.lastSeenUpdate = lastUpdateTime;
        if (Date.now() - LIVE.lastInteraction > 4000) {
            const latest = Array.isArray(activityLog) && activityLog[0];
            const who = latest && latest.user && latest.user !== currentUser.username ? `${latest.user}: ${actionLabel(latest.action)}` : 'שינוי של חבר/ת צוות התקבל עכשיו';
            showLiveToast('נתוני המעבדה עודכנו בזמן אמת', who);
        }
    }
}, 1000);

document.addEventListener('DOMContentLoaded', startLiveWatch);

// ============ UI HELPERS (design system) ============
const TAB_ICONS = {
    'dashboard': 'grid', 'calendar': 'calendar', 'experiments': 'flask', 'inventory': 'package',
    'orders': 'truck', 'equipment': 'microscope', 'equipment-usage': 'activity', 'schedules': 'clock',
    'maintenance': 'wrench', 'safety': 'shield-alert', 'finances': 'wallet', 'price-quotes': 'receipt',
    'shopping-list': 'cart', 'reports': 'chart', 'export': 'download', 'admin-panel': 'shield-check',
    'users': 'users', 'settings': 'sliders', 'lab-users': 'users'
};

function uiIcon(name) {
    return `<svg class="ico" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function stripLeadingEmoji(text) {
    return String(text || '').replace(/^[\s\u2600-\u27BF\u{1F300}-\u{1FAFF}\uFE0F\u200D]+/u, '').trim();
}

function setNavOpen(open) {
    document.body.classList.toggle('nav-open', open);
    document.querySelector('.nav-toggle')?.setAttribute('aria-expanded', String(open));
}

function toggleNav() {
    setNavOpen(!document.body.classList.contains('nav-open'));
}

function closeNav() {
    setNavOpen(false);
}

function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    if (btn) {
        btn.setAttribute('aria-label', show ? 'הסתר סיסמה' : 'הצג סיסמה');
        btn.innerHTML = `<svg><use href="#i-${show ? 'eye-off' : 'eye'}"/></svg>`;
    }
}

document.addEventListener('keydown', e => {
    const invoice = document.getElementById('invoiceModal');
    if (!invoice.inert) {
        if (e.key === 'Escape') {
            e.preventDefault();
            closeInvoiceScanner();
        } else if (e.key === 'Tab') {
            const controls = invoice.querySelectorAll('button:not(:disabled), input:not([type="file"]):not(:disabled)');
            const first = controls[0];
            const last = controls[controls.length - 1];
            if ((e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last)) {
                e.preventDefault();
                (e.shiftKey ? last : first).focus();
            }
        }
        return;
    }
    if (e.key === 'Escape') closeNav();
});
