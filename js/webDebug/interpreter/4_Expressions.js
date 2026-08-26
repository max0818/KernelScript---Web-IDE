// 4_Expressions.js — ВЫПОЛНЕНИЕ ВЫРАЖЕНИЙ

class ExpressionExecutor extends BaseInterpreter {
    constructor() {
        super();
    }

    // ========== ТОЧКА ВХОДА ==========
    evaluate(expr) {
        if (!expr) {
            this.log('⚠️ Пустое выражение, возвращаем null');
            return null;
        }

        this.log(`🔢 Вычисление выражения: ${expr.type}`, expr);

        let result;

        switch (expr.type) {
            case 'NumberLiteral':
                result = expr.value;
                break;

            case 'StringLiteral':
                result = expr.value;
                break;

            case 'BooleanLiteral':
                result = expr.value;
                break;

            case 'Identifier':
                result = this.evaluateIdentifier(expr);
                break;

            case 'BinaryExpression':
                result = this.evaluateBinary(expr);
                break;

            case 'UnaryExpression':
                result = this.evaluateUnary(expr);
                break;

            case 'AssignmentExpression':
                result = this.evaluateAssignment(expr);
                break;

            case 'CallExpression':
                result = this.evaluateCall(expr);
                break;

            case 'MemberExpression':
                result = this.evaluateMember(expr);
                break;

            case 'MemberCallExpression':
                result = this.evaluateMemberCall(expr);
                break;

            case 'ArrayLiteral':
                result = this.evaluateArray(expr);
                break;

            case 'ObjectLiteral':
                result = this.evaluateObject(expr);
                break;

            case 'NewExpression':
                result = this.evaluateNew(expr);
                break;

            case 'TernaryExpression':
                result = this.evaluateTernary(expr);
                break;

            case 'UpdateExpression':
                result = this.evaluateUpdate(expr);
                break;

            case 'ThisExpression':
                result = this.getThis();
                break;

            case 'SuperExpression':
                result = this.getSuper();
                break;

            case 'SuperCallExpression':
                result = this.evaluateSuperCall(expr);
                break;

            case 'FunctionDeclaration':
                result = this.evaluateFunctionDeclaration(expr);
                break;

            default:
                this.logError(`Неизвестный тип выражения: ${expr.type}`);
                throw new Error(`Неизвестный тип выражения: ${expr.type}`);
        }

        this.log(`  ✅ Результат: ${this.formatValue(result)}`);
        return result;
    }

    // ========== ИДЕНТИФИКАТОР ==========
    evaluateIdentifier(expr) {
        const name = expr.name;
        
        // Проверяем встроенные объекты (Math, Console и т.д.)
        if (this.hasFlag('Math') && name === 'Math') {
            return this.getMathObject();
        }
        if (this.hasFlag('Console') && name === 'Console') {
            return this.getConsoleObject();
        }

		// ⭐ ПРОВЕРЯЕМ, НЕ ЯВЛЯЕТСЯ ЛИ ИМЯ КЛАССОМ
		try {
			const classDef = this.env.getClass(name);
			if (classDef) {
				// Возвращаем объект класса (если он есть в окружении)
				try {
					return this.env.get(name);
				} catch (e) {
					// Если объекта класса нет — создаём его
					const classObject = {};
					// Добавляем статические члены
					for (const prop of classDef.staticProperties || []) {
						if (prop.type === 'FieldDeclaration') {
							classObject[prop.name] = prop.value ? this.evaluate(prop.value) : null;
						}
					}
					this.env.declare(name, classObject, 'object', 'var', false);
					return classObject;
				}
			}
		} catch (e) {
			// Не класс — продолжаем
		}

        // Ищем в окружении
        try {
            const value = this.env.get(name);
            this.log(`  ↳ Переменная: ${name} = ${this.formatValue(value)}`);
            return value;
        } catch (error) {
            this.logError(`Переменная '${name}' не определена`, error);
            throw error;
        }
    }

    // ========== БИНАРНЫЕ ВЫРАЖЕНИЯ ==========
    evaluateBinary(expr) {
        this.log(`  🔢 Бинарная операция: ${expr.operator}`);
        const left = this.evaluate(expr.left);
        const right = this.evaluate(expr.right);
        this.log(`  ↳ Лево: ${this.formatValue(left)}, Право: ${this.formatValue(right)}`);

        let result;

        switch (expr.operator) {
            // Арифметика
            case '+':
                // Конкатенация строк
                if (typeof left === 'string' || typeof right === 'string') {
                    result = String(left) + String(right);
                } else {
                    TypeSystem.checkArithmetic(left, right);
                    result = left + right;
                }
                break;
            case '-':
                TypeSystem.checkArithmetic(left, right);
                result = left - right;
                break;
            case '*':
                TypeSystem.checkArithmetic(left, right);
                result = left * right;
                break;
            case '/':
                TypeSystem.checkArithmetic(left, right);
                if (right === 0) {
                    throw new Error('Деление на ноль');
                }
                result = left / right;
                break;
            case '%':
                TypeSystem.checkArithmetic(left, right);
                result = left % right;
                break;
            case '**':
                TypeSystem.checkArithmetic(left, right);
                result = Math.pow(left, right);
                break;

            // Сравнение
            case '==':
                result = this.isEqual(left, right);
                break;
            case '!=':
                result = !this.isEqual(left, right);
                break;
            case '<':
                TypeSystem.checkComparison(left, right);
                result = left < right;
                break;
            case '>':
                TypeSystem.checkComparison(left, right);
                result = left > right;
                break;
            case '<=':
                TypeSystem.checkComparison(left, right);
                result = left <= right;
                break;
            case '>=':
                TypeSystem.checkComparison(left, right);
                result = left >= right;
                break;

            // Логика
            case 'and':
                result = this.isTruthy(left) && this.isTruthy(right);
                break;
            case 'or':
                result = this.isTruthy(left) || this.isTruthy(right);
                break;

            default:
                throw new Error(`Неизвестный оператор: ${expr.operator}`);
        }

        this.log(`  ✅ Результат: ${this.formatValue(result)}`);
        return result;
    }

    // ========== УНАРНЫЕ ВЫРАЖЕНИЯ ==========
    evaluateUnary(expr) {
        this.log(`  🔢 Унарная операция: ${expr.operator}`);
        const operand = this.evaluate(expr.operand);
        this.log(`  ↳ Операнд: ${this.formatValue(operand)}`);

        let result;

        switch (expr.operator) {
            case '-':
                TypeSystem.checkArithmetic(operand, 0);
                result = -operand;
                break;
            case 'not':
                result = !this.isTruthy(operand);
                break;
            default:
                throw new Error(`Неизвестный унарный оператор: ${expr.operator}`);
        }

        this.log(`  ✅ Результат: ${this.formatValue(result)}`);
        return result;
    }

    // ========== ПРИСВОЕНИЕ ==========
    evaluateAssignment(expr) {
        this.log(`  📝 Присвоение: ${expr.operator}`);
        const right = this.evaluate(expr.right);
        this.log(`  ↳ Значение: ${this.formatValue(right)}`);

        // Проверяем тип левой части
        if (expr.left.type === 'Identifier') {
            const name = expr.left.name;
            
            // Проверяем, существует ли переменная
            if (!this.env.has(name)) {
                // Создаём новую переменную (как var)
                this.env.declare(name, right, 'any', 'var', false);
                this.log(`  ↳ Создана новая переменная: ${name}`);
                return right;
            }

            // Получаем информацию о переменной
            const info = this.env.getInfo(name);
            
            // Проверяем, не константа ли
            if (info.isConst) {
                throw new Error(`Нельзя изменить константу '${name}'`);
            }

            // Проверяем тип
            if (info.type && info.type !== 'any') {
                TypeSystem.checkType(right, info.type, `присвоение переменной '${name}'`);
            }

            // Устанавливаем значение
            this.env.set(name, right);
            return right;
        }

        if (expr.left.type === 'MemberExpression') {
            // Присвоение свойства объекта: obj.prop = value
            const obj = this.evaluate(expr.left.object);
            const prop = expr.left.computed 
                ? this.evaluate(expr.left.property)
                : expr.left.property;
            
            if (typeof obj !== 'object' || obj === null) {
                throw new Error(`Нельзя присвоить свойство не-объекту`);
            }
            
            obj[prop] = right;
            return right;
        }

        throw new Error(`Нельзя присвоить значение этому выражению`);
    }

    // ========== ВЫЗОВ ФУНКЦИИ ==========
    evaluateCall(expr) {
        this.log(`  📞 Вызов функции: ${expr.name}`);
        const args = expr.arguments.map(arg => this.evaluate(arg));
        this.log(`  ↳ Аргументы: ${args.map(a => this.formatValue(a)).join(', ')}`);

        // Проверяем встроенные функции
        if (this.hasFlag('Console')) {
            if (expr.name === 'print') {
                const value = args.length > 0 ? args[0] : '';
                this.log(`  🖨️  Print: ${this.formatValue(value)}`);
                //console.log(value);
				this.getConsoleObject().print(value);
                return;
            }
            if (expr.name === 'input') {
				const prompt = args.length > 0 ? String(args[0]) : '';
                const result = prompt(prompt);
                this.log(`  ⌨️  Input: ${this.formatValue(result)}`);
				this.getConsoleObject().input(prompt);
                return result;
            }
            if (expr.name === 'clear') {
                //console.clear();
				this.getConsoleObject().clear();
                return;
            }
        }

        if (this.hasFlag('Math')) {
            const math = this.getMathObject();
            if (math[expr.name] !== undefined) {
                const result = typeof math[expr.name] === 'function'
                    ? math[expr.name](...args)
                    : math[expr.name];
                this.log(`  ✅ Результат: ${this.formatValue(result)}`);
                return result;
            }
        }

        // Ищем функцию в окружении
        try {
            const func = this.env.getFunction(expr.name);
            this.log(`  ↳ Найдена функция: ${expr.name}`);
            
            // Выполняем функцию
            const result = this.callFunction(func, args);
            return result;
        } catch (error) {
            this.logError(`Функция '${expr.name}' не определена`, error);
            throw error;
        }
    }

    // ========== ВЫЗОВ ФУНКЦИИ (ВНУТРЕННИЙ) ==========
    callFunction(func, args) {
        this.log(`  📞 Выполнение функции: ${func.name || 'anonymous'}`);
        
        // Создаём новое окружение для функции
        const oldEnv = this.env;
        const funcEnv = oldEnv.createChild();
        this.env = funcEnv;
        this.pushCall({ name: func.name || 'anonymous', args: args });

        try {
            // Передаём параметры
            if (func.params) {
                for (let i = 0; i < func.params.length; i++) {
                    const param = func.params[i];
                    let value = i < args.length ? args[i] : null;
                    
                    // Дефолтное значение
                    if (value === null && param.default !== null) {
                        value = this.evaluate(param.default);
                    }
                    
                    // Проверка типа
                    if (param.type && param.type !== 'any') {
                        TypeSystem.checkType(value, param.type, `параметр '${param.name}'`);
                    }
                    
                    funcEnv.declare(param.name, value, param.type, 'var', false);
                }
            }

            // Rest-параметр
            if (func.restParam) {
                const restArgs = args.slice(func.params ? func.params.length : 0);
                funcEnv.declare(func.restParam.name, restArgs, 'array', 'var', false);
            }

            // Выполняем тело функции
            const statementExecutor = new StatementExecutor();
            statementExecutor.env = funcEnv;
            
            // Сбрасываем return перед выполнением
            this.clearReturn();
            
            // Выполняем блок
            statementExecutor.executeBlock(func.body);
            
            // Получаем результат
            const result = this.getReturn();
            this.clearReturn();
            
            // Проверяем тип возврата
            if (func.returnType && func.returnType !== 'any' && result !== null) {
                TypeSystem.checkType(result, func.returnType, `возврат функции '${func.name || 'anonymous'}'`);
            }
            
            this.log(`  ✅ Функция вернула: ${this.formatValue(result)}`);
            return result;
        } finally {
            // Восстанавливаем окружение
            this.env = oldEnv;
            this.popCall();
        }
    }

    // ========== ДОСТУП К СВОЙСТВУ ==========
    evaluateMember(expr) {
        this.log(`  🔍 Доступ к свойству`);
        const obj = this.evaluate(expr.object);
        const prop = expr.computed 
            ? this.evaluate(expr.property)
            : expr.property;
        
        this.log(`  ↳ Объект: ${this.formatValue(obj)}, Свойство: ${this.formatValue(prop)}`);

        if (obj === null || obj === undefined) {
            throw new Error(`Нельзя получить свойство у null или undefined`);
        }

        const result = obj[prop];
        this.log(`  ✅ Результат: ${this.formatValue(result)}`);
        return result;
    }

    // ========== ВЫЗОВ МЕТОДА ==========
    evaluateMemberCall(expr) {
        this.log(`  📞 Вызов метода: ${expr.property}`);
        const obj = this.evaluate(expr.object);
        const args = expr.arguments.map(arg => this.evaluate(arg));
        this.log(`  ↳ Аргументы: ${args.map(a => this.formatValue(a)).join(', ')}`);

        if (obj === null || obj === undefined) {
            throw new Error(`Нельзя вызвать метод у null или undefined`);
        }

        const method = obj[expr.property];
        if (typeof method !== 'function') {
            throw new Error(`Свойство '${expr.property}' не является функцией`);
        }

        // Вызываем метод с объектом как this
        const result = method.apply(obj, args);
        this.log(`  ✅ Результат: ${this.formatValue(result)}`);
        return result;
    }

    // ========== МАССИВ ==========
    evaluateArray(expr) {
		this.log(`  📦 Создание массива`);
		const elements = expr.elements.map(el => this.evaluate(el));
		this.log(`  ↳ Элементы: ${elements.map(e => this.formatValue(e)).join(', ')}`);
		
		// ⭐ ПРОВЕРЯЕМ ТИПЫ ЭЛЕМЕНТОВ
		const elementType = TypeSystem.getArrayType(elements);
		this.log(`  ↳ Тип элементов: ${elementType}`);
		
		// Сохраняем тип массива как свойство
		elements._elementType = elementType;
		
		return elements;
	}

    // ========== ОБЪЕКТ ==========
    evaluateObject(expr) {
        this.log(`  📦 Создание объекта`);
        const obj = {};
        for (const prop of expr.properties) {
            const value = this.evaluate(prop.value);
            obj[prop.key] = value;
            this.log(`  ↳ ${prop.key}: ${this.formatValue(value)}`);
        }
        return obj;
    }

    // ========== NEW ==========
    evaluateNew(expr) {
        this.log(`  🏗️  Создание экземпляра класса: ${expr.className}`);
        const args = expr.arguments.map(arg => this.evaluate(arg));
        this.log(`  ↳ Аргументы: ${args.map(a => this.formatValue(a)).join(', ')}`);

        // Ищем класс
        try {
            const classDef = this.env.getClass(expr.className);
            this.log(`  ↳ Класс найден`);
            
            // Создаём экземпляр
            const instance = {};
            
            // Сохраняем this
            const oldThis = this.getThis();
            this.setThis(instance);
            
            try {
                // Вызываем конструктор
                if (classDef.constructor) {
                    this.log(`  ↳ Вызов конструктора`);
                    const result = this.callFunction(classDef.constructor, args);
                    // Если конструктор вернул объект — используем его
                    if (typeof result === 'object' && result !== null) {
                        this.log(`  ↳ Конструктор вернул объект`);
                        return result;
                    }
                }
                
                // Добавляем методы из класса
                for (const method of classDef.methods) {
                    instance[method.name] = (...methodArgs) => {
                        const oldThis = this.getThis();
                        this.setThis(instance);
                        try {
                            const result = this.callFunction(method, methodArgs);
                            return result;
                        } finally {
                            this.setThis(oldThis);
                        }
                    };
                }
            } finally {
                this.setThis(oldThis);
            }
            
            this.log(`  ✅ Экземпляр создан`);
            return instance;
        } catch (error) {
            this.logError(`Класс '${expr.className}' не найден`, error);
            throw error;
        }
    }

    // ========== ТЕРНАРНЫЙ ОПЕРАТОР ==========
    evaluateTernary(expr) {
        this.log(`  🔀 Тернарный оператор`);
        const condition = this.evaluate(expr.condition);
        this.log(`  ↳ Условие: ${this.formatValue(condition)} → ${this.isTruthy(condition) ? 'true' : 'false'}`);
        
        const result = this.isTruthy(condition)
            ? this.evaluate(expr.then)
            : this.evaluate(expr.else);
        
        this.log(`  ✅ Результат: ${this.formatValue(result)}`);
        return result;
    }

    // ========== UPDATE (++ / --) ==========
    evaluateUpdate(expr) {
        this.log(`  🔄 Update: ${expr.operator}`);
        const arg = expr.argument;
        
        if (arg.type === 'Identifier') {
            const name = arg.name;
            const current = this.env.get(name);
            
            if (typeof current !== 'number') {
                throw new Error(`Оператор ${expr.operator} можно применять только к числам`);
            }
            
            const newValue = expr.operator === '++' ? current + 1 : current - 1;
            this.env.set(name, newValue);
            this.log(`  ↳ ${name}: ${current} → ${newValue}`);
            return expr.prefix ? newValue : current;
        }
        
        if (arg.type === 'MemberExpression') {
            const obj = this.evaluate(arg.object);
            const prop = arg.computed 
                ? this.evaluate(arg.property)
                : arg.property;
            
            if (typeof obj !== 'object' || obj === null) {
                throw new Error(`Нельзя применить ${expr.operator} к не-объекту`);
            }
            
            const current = obj[prop];
            if (typeof current !== 'number') {
                throw new Error(`Оператор ${expr.operator} можно применять только к числам`);
            }
            
            const newValue = expr.operator === '++' ? current + 1 : current - 1;
            obj[prop] = newValue;
            this.log(`  ↳ ${prop}: ${current} → ${newValue}`);
            return expr.prefix ? newValue : current;
        }
        
        throw new Error(`Оператор ${expr.operator} нельзя применить к этому выражению`);
    }

    // ========== SUPER CALL ==========
    evaluateSuperCall(expr) {
        this.log(`  📞 Вызов super()`);
        const args = expr.arguments.map(arg => this.evaluate(arg));
        this.log(`  ↳ Аргументы: ${args.map(a => this.formatValue(a)).join(', ')}`);
        
        const superObj = this.getSuper();
        if (!superObj) {
            throw new Error('super() может быть вызван только в конструкторе');
        }
        
        // Ищем конструктор в родительском классе
        if (superObj.constructor) {
            const result = this.callFunction(superObj.constructor, args);
            return result;
        }
        
        throw new Error('Родительский класс не имеет конструктора');
    }

    // ========== FUNCTION DECLARATION ==========
    evaluateFunctionDeclaration(expr) {
        this.log(`  📝 Объявление функции`);
        // Просто возвращаем объект функции (для присвоения в переменную)
        return {
            params: expr.params,
            restParam: expr.restParam,
            returnType: expr.returnType,
            body: expr.body,
            isArrow: expr.isArrow || false,
            name: expr.name || null
        };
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
