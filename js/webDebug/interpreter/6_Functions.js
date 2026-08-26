// 6_Functions.js — ВЫПОЛНЕНИЕ ФУНКЦИЙ

class FunctionExecutor extends BaseInterpreter {
    constructor() {
        super();
        this.expressionExecutor = new ExpressionExecutor();
        this.statementExecutor = new StatementExecutor();
    }

    // ========== ВЫЗОВ ФУНКЦИИ ==========
    callFunction(func, args, context = null) {
        const funcName = func.name || 'anonymous';
        this.log(`📞 Вызов функции: ${funcName}`);
        this.log(`  ↳ Аргументы: ${args.map(a => this.formatValue(a)).join(', ')}`);

        // Проверяем количество аргументов
        const requiredParams = func.params ? func.params.filter(p => p.default === null).length : 0;
        const totalParams = func.params ? func.params.length : 0;
        
        if (!func.restParam && args.length < requiredParams) {
            throw new Error(
                `Функция '${funcName}' ожидает минимум ${requiredParams} аргументов, получено ${args.length}`
            );
        }
        if (!func.restParam && args.length > totalParams) {
            throw new Error(
                `Функция '${funcName}' ожидает ${totalParams} аргументов, получено ${args.length}`
            );
        }

        // Создаём новое окружение для функции
        const oldEnv = this.env;
        const funcEnv = this.env.createChild();
        this.env = funcEnv;
        
        // Сохраняем this
        const oldThis = this.getThis();
        if (context !== null) {
            this.setThis(context);
        }

        this.pushCall({ name: funcName, args: args });

        try {
            // Передаём параметры
            let paramIndex = 0;
            for (const param of func.params || []) {
                let value;
                
                if (paramIndex < args.length) {
                    value = args[paramIndex];
                } else if (param.default !== null) {
                    value = this.expressionExecutor.evaluate(param.default);
                } else {
                    throw new Error(`Обязательный параметр '${param.name}' не передан`);
                }

                // Проверка типа
                if (param.type && param.type !== 'any') {
                    TypeSystem.checkType(value, param.type, `параметр '${param.name}' в функции '${funcName}'`);
                }

                funcEnv.declare(
					param.name,
					value,
					param.type || 'any',
					'var',
					false,
					param.arrayElementType || null
				);
                paramIndex++;
            }

            // Rest-параметр
            if (func.restParam) {
                const restArgs = args.slice(paramIndex);
                funcEnv.declare(
					func.restParam.name,
					restArgs,
					'array',
					'var',
					false,
					func.restParam.arrayElementType || null
				);
                this.log(`  ↳ Rest-параметр ${func.restParam.name} = [${restArgs.map(a => this.formatValue(a)).join(', ')}]`);
            }

            // Проверка Typing для параметров
            if (this.hasFlag('Typing')) {
                for (const param of func.params || []) {
                    TypeSystem.checkTypingRequired(
                        true,
                        param.type,
                        param.name,
                        `параметр функции '${funcName}'`
                    );
                }
            }

            // Выполняем тело функции
            this.log(`  ↳ Выполнение тела функции`);
            
            // Сбрасываем return перед выполнением
            this.clearReturn();

            // Выполняем блок
            this.statementExecutor.env = this.env;
            this.statementExecutor.execute(func.body);

            // Получаем результат
            const result = this.getReturn();
            this.clearReturn();

            // Проверяем тип возврата
            if (func.returnType && func.returnType !== 'any') {
                if (result === null) {
                    // null допустим для любого типа
                } else {
                    TypeSystem.checkType(result, func.returnType, `возврат функции '${funcName}'`);
                }
            }

            this.log(`  ✅ Функция вернула: ${this.formatValue(result)}`);
            return result;

        } finally {
            // Восстанавливаем окружение
            this.env = oldEnv;
            this.setThis(oldThis);
            this.popCall();
        }
    }

    // ========== ВЫЗОВ МЕТОДА ОБЪЕКТА ==========
    callMethod(instance, methodName, args) {
        this.log(`📞 Вызов метода: ${methodName}`);
        
        // Проверяем, есть ли такой метод у объекта
        if (typeof instance[methodName] !== 'function') {
            throw new Error(`Метод '${methodName}' не найден в объекте`);
        }

        // Получаем функцию
        const method = instance[methodName];
        
        // Если метод — это функция KS (с params и body)
        if (method.params !== undefined && method.body !== undefined) {
            return this.callFunction(method, args, instance);
        }

        // Если это обычная JS-функция
        return method.apply(instance, args);
    }

    // ========== СОЗДАНИЕ ЭКЗЕМПЛЯРА КЛАССА ==========
    instantiateClass(className, args) {
        this.log(`🏗️  Создание экземпляра класса: ${className}`);
        this.log(`  ↳ Аргументы: ${args.map(a => this.formatValue(a)).join(', ')}`);

        // Ищем класс
        const classDef = this.env.getClass(className);
        if (!classDef) {
            throw new Error(`Класс '${className}' не определён`);
        }

        // Создаём экземпляр
        const instance = {};
        
        // Сохраняем this
        const oldThis = this.getThis();
        this.setThis(instance);

        try {
            // Вызываем конструктор
            if (classDef.constructor) {
                this.log(`  ↳ Вызов конструктора`);
                const result = this.callFunction(classDef.constructor, args, instance);
                
                // Если конструктор вернул объект — используем его
                if (typeof result === 'object' && result !== null) {
                    this.log(`  ↳ Конструктор вернул объект`);
                    return result;
                }
            }

            // Добавляем методы в экземпляр
            for (const method of classDef.methods || []) {
                // Создаём обёртку для метода с правильным this
                instance[method.name] = (...methodArgs) => {
                    const oldThis = this.getThis();
                    this.setThis(instance);
                    try {
                        return this.callFunction(method, methodArgs, instance);
                    } finally {
                        this.setThis(oldThis);
                    }
                };
            }

            // Добавляем статические свойства в класс (не в экземпляр)
            // Они уже есть в classDef

            this.log(`  ✅ Экземпляр создан`);
            return instance;

        } finally {
            this.setThis(oldThis);
        }
    }

    // ========== ВЫЗОВ SUPER ==========
    callSuper(instance, args) {
        this.log(`📞 Вызов super()`);
        
        // Получаем родительский класс
        const classDef = this.env.getClass(instance._class || '');
        if (!classDef || !classDef.superClass) {
            throw new Error('super() может быть вызван только в классе с родителем');
        }

        const superClass = this.env.getClass(classDef.superClass);
        if (!superClass) {
            throw new Error(`Родительский класс '${classDef.superClass}' не найден`);
        }

        // Вызываем конструктор родителя
        if (superClass.constructor) {
            return this.callFunction(superClass.constructor, args, instance);
        }

        throw new Error(`Родительский класс '${classDef.superClass}' не имеет конструктора`);
    }

    // ========== ПРОВЕРКА ФУНКЦИЙ ==========
    
    // Проверка, является ли объект функцией KS
    isKSFunction(value) {
        return typeof value === 'object' &&
               value !== null &&
               value.params !== undefined &&
               value.body !== undefined;
    }

    // Получение информации о функции
    getFunctionInfo(name) {
        try {
            return this.env.getFunction(name);
        } catch (error) {
            // Проверяем встроенные функции
            if (this.hasFlag('Math')) {
                const math = this.getMathObject();
                if (math[name] !== undefined) {
                    return {
                        name: name,
                        params: [],
                        returnType: 'any',
                        body: null,
                        isBuiltin: true,
                        value: math[name]
                    };
                }
            }
            throw error;
        }
    }

    // ========== ВСТРОЕННЫЕ ОБЪЕКТЫ ==========

    getConsoleObject() {
        return {
            print: (...args) => debugConsole.print(...args),
            input: (prompt) => debugConsole.input(prompt),
            clear: () => debugConsole.clear()
        };
    }

    getMathObject() {
        return {
            PI: Math.PI,
            E: Math.E,
            sqrt: (x) => Math.sqrt(x),
            cbrt: (x) => Math.cbrt(x),
            random: () => Math.random(),
            round: (x) => Math.round(x),
            floor: (x) => Math.floor(x),
            ceil: (x) => Math.ceil(x),
            min: (...args) => Math.min(...args),
            max: (...args) => Math.max(...args),
            toInt: (x) => parseInt(x),
            toFloat: (x) => parseFloat(x)
        };
    }
}
