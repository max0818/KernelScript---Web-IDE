// 7_Classes.js — ВЫПОЛНЕНИЕ КЛАССОВ

class ClassExecutor extends BaseInterpreter {
    constructor() {
        super();
        this.expressionExecutor = new ExpressionExecutor();
        this.functionExecutor = new FunctionExecutor();
    }

    // ========== СОЗДАНИЕ ЭКЗЕМПЛЯРА КЛАССА ==========
    instantiateClass(className, args) {
        this.log(`🏗️  Создание экземпляра класса: ${className}`);
        this.log(`  ↳ Аргументы: ${args.map(a => this.formatValue(a)).join(', ')}`);

        // Получаем определение класса
        const classDef = this.getClassDefinition(className);
        if (!classDef) {
            throw new Error(`Класс '${className}' не определён`);
        }

        // Создаём экземпляр
        const instance = {};
        
        // Сохраняем имя класса в экземпляре (для super)
        instance._class = className;
        
        // Добавляем поля (со значениями по умолчанию)
        for (const prop of classDef.properties || []) {
            let value = prop.value ? this.expressionExecutor.evaluate(prop.value) : null;
            // Проверяем тип поля
            if (prop.fieldType && prop.fieldType !== 'any' && value !== null) {
                TypeSystem.checkType(value, prop.fieldType, `поле '${prop.name}' класса '${className}'`);
            }
            instance[prop.name] = value;
        }

        // Сохраняем this
        const oldThis = this.getThis();
        this.setThis(instance);

        try {
            // Вызываем конструктор
            if (classDef.constructor) {
                this.log(`  ↳ Вызов конструктора`);
                
                // Проверяем Typing для параметров конструктора
                if (this.hasFlag('Typing')) {
                    for (const param of classDef.constructor.params || []) {
                        TypeSystem.checkTypingRequired(
                            true,
                            param.type,
                            param.name,
                            `параметр конструктора класса '${className}'`
                        );
                    }
                }

                // Вызываем конструктор с правильным this
                const result = this.functionExecutor.callFunction(
                    classDef.constructor,
                    args,
                    instance
                );
                
                // Если конструктор вернул объект — используем его
                if (typeof result === 'object' && result !== null) {
                    this.log(`  ↳ Конструктор вернул объект`);
                    return result;
                }
            }

            // Добавляем методы в экземпляр
            for (const method of classDef.methods || []) {
                // Пропускаем конструктор (он уже обработан)
                if (method.isConstructor) continue;
                
                // Создаём обёртку для метода
                instance[method.name] = (...methodArgs) => {
                    const oldThis = this.getThis();
                    this.setThis(instance);
                    try {
                        return this.functionExecutor.callFunction(method, methodArgs, instance);
                    } finally {
                        this.setThis(oldThis);
                    }
                };
            }

            this.log(`  ✅ Экземпляр создан`);
            return instance;

        } finally {
            this.setThis(oldThis);
        }
    }

    // ========== ПОЛУЧЕНИЕ ОПРЕДЕЛЕНИЯ КЛАССА ==========
    getClassDefinition(className) {
        return this.env.getClass(className);
    }

    // ========== ДОСТУП К СТАТИЧЕСКИМ ЧЛЕНАМ ==========
    getStaticProperty(className, propName) {
        const classDef = this.getClassDefinition(className);
        if (!classDef) {
            throw new Error(`Класс '${className}' не определён`);
        }

        // Ищем в статических полях
        for (const prop of classDef.staticProperties || []) {
            if (prop.name === propName) {
                return prop.value !== null ? this.expressionExecutor.evaluate(prop.value) : null;
            }
        }

        // Ищем в статических методах
        for (const method of classDef.staticProperties || []) {
            if (method.name === propName && method.type === 'MethodDeclaration') {
                return method;
            }
        }

        throw new Error(`Статический член '${propName}' не найден в классе '${className}'`);
    }

    // ========== ВЫЗОВ СТАТИЧЕСКОГО МЕТОДА ==========
    callStaticMethod(className, methodName, args) {
        const classDef = this.getClassDefinition(className);
        if (!classDef) {
            throw new Error(`Класс '${className}' не определён`);
        }

        // Ищем статический метод
        let method = null;
        for (const prop of classDef.staticProperties || []) {
            if (prop.name === methodName && prop.type === 'MethodDeclaration') {
                method = prop;
                break;
            }
        }

        if (!method) {
            throw new Error(`Статический метод '${methodName}' не найден в классе '${className}'`);
        }

        // Вызываем статический метод (без this)
        return this.functionExecutor.callFunction(method, args, null);
    }

    // ========== ОБРАБОТКА SUPER ==========
    getSuperClass(className) {
        const classDef = this.getClassDefinition(className);
        if (!classDef) {
            throw new Error(`Класс '${className}' не определён`);
        }

        if (!classDef.superClass) {
            throw new Error(`Класс '${className}' не имеет родителя`);
        }

        return this.getClassDefinition(classDef.superClass);
    }

    callSuperMethod(instance, methodName, args) {
        const className = instance._class;
        if (!className) {
            throw new Error('super может быть вызван только внутри класса');
        }

        const superClass = this.getSuperClass(className);
        if (!superClass) {
            throw new Error(`Класс '${className}' не имеет родителя`);
        }

        // Ищем метод в родительском классе
        let method = null;
        for (const m of superClass.methods || []) {
            if (m.name === methodName) {
                method = m;
                break;
            }
        }

        if (!method) {
            throw new Error(`Метод '${methodName}' не найден в родительском классе`);
        }

        // Вызываем метод родителя с текущим this
        const oldThis = this.getThis();
        this.setThis(instance);
        try {
            return this.functionExecutor.callFunction(method, args, instance);
        } finally {
            this.setThis(oldThis);
        }
    }

    // ========== ПРОВЕРКА НАСЛЕДОВАНИЯ ==========
    isSubclass(className, parentName) {
        let classDef = this.getClassDefinition(className);
        while (classDef) {
            if (classDef.superClass === parentName) {
                return true;
            }
            classDef = classDef.superClass ? this.getClassDefinition(classDef.superClass) : null;
        }
        return false;
    }

    // ========== ПОЛУЧЕНИЕ ВСЕХ МЕТОДОВ КЛАССА (ВКЛЮЧАЯ РОДИТЕЛЬСКИЕ) ==========
    getAllMethods(className) {
        const methods = {};
        let classDef = this.getClassDefinition(className);
        
        while (classDef) {
            for (const method of classDef.methods || []) {
                if (!methods[method.name]) {
                    methods[method.name] = method;
                }
            }
            classDef = classDef.superClass ? this.getClassDefinition(classDef.superClass) : null;
        }
        
        return methods;
    }

    // ========== ПРОВЕРКА ПРИВАТНЫХ ПОЛЕЙ ==========
    checkPrivateAccess(instance, propName) {
        const className = instance._class;
        if (!className) {
            throw new Error('Приватное поле может быть доступно только внутри класса');
        }

        const classDef = this.getClassDefinition(className);
        if (!classDef) {
            throw new Error(`Класс '${className}' не определён`);
        }

        // Проверяем, что поле приватное и принадлежит этому классу
        let found = false;
        let isPrivate = false;
        
        for (const prop of classDef.properties || []) {
            if (prop.name === propName) {
                found = true;
                isPrivate = prop.isPrivate || false;
                break;
            }
        }

        if (!found) {
            // Проверяем в родительских классах
            let parentDef = classDef.superClass ? this.getClassDefinition(classDef.superClass) : null;
            while (parentDef) {
                for (const prop of parentDef.properties || []) {
                    if (prop.name === propName) {
                        found = true;
                        isPrivate = prop.isPrivate || false;
                        break;
                    }
                }
                if (found) break;
                parentDef = parentDef.superClass ? this.getClassDefinition(parentDef.superClass) : null;
            }
        }

        if (!found) {
            throw new Error(`Поле '${propName}' не найдено в классе '${className}'`);
        }

        if (isPrivate) {
            // Приватное поле доступно только внутри класса
            // Проверяем, что текущий this соответствует экземпляру
            const currentThis = this.getThis();
            if (currentThis !== instance) {
                throw new Error(`Приватное поле '${propName}' доступно только внутри класса`);
            }
        }

        return true;
    }
}
