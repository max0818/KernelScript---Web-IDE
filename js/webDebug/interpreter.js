// Interpreter by DeepSeek
class KSInterpreter {
    constructor(ast, debug = true, consoleInstance = null) {
        this.ast = ast;
        this.variables = {};
        this.functions = {};
        this.classes = {};
        this.flags = new Set();
        this.returnValue = null;
        this.breakFlag = false;
        this.currentThis = null;
        this.scopeStack = [];
        this.currentScope = {};
        this.debug = debug;
        this.stepCounter = 0;
        this.console = consoleInstance;
        
        // ⭐ MathFunctions теперь создаются динамически через геттер
        this._mathFunctions = null;
    }

    // ⭐ ГЕТТЕР ДЛЯ MATH — создаётся только при запросе
    get mathFunctions() {
        if (this._mathFunctions === null) {
            this._mathFunctions = {
                sqrt: function(x) { return Math.sqrt(x); },
                cbrt: function(x) { return Math.cbrt(x); },
                random: function() { return Math.random(); },
                round: function(x) { return Math.round(x); },
                floor: function(x) { return Math.floor(x); },
                min: function(...args) { return Math.min(...args); },
                max: function(...args) { return Math.max(...args); },
                PI: Math.PI,
                E: Math.E,
                toInt: function(x) { return parseInt(x); },
                toFloat: function(x) { return parseFloat(x); }
            };
        }
        return this._mathFunctions;
    }

    // ========== ДЕБАГ ==========

    log(message, data = null) {
        if (!this.debug) return;
        this.stepCounter++;
        const prefix = `[${String(this.stepCounter).padStart(4, '0')}]`;
        if (data !== null) {
            console.log(`${prefix} ${message}`, data);
        } else {
            console.log(`${prefix} ${message}`);
        }
    }

    logScope() {
        if (!this.debug) return;
        console.log(`  📦 Текущая область:`, this.currentScope);
        console.log(`  📚 Стек областей:`, this.scopeStack.length);
    }

    logError(message) {
        console.error(`❌ Ошибка: ${message}`);
        console.trace('Стек вызовов:');
    }

    // ========== УПРАВЛЕНИЕ ОБЛАСТЯМИ ==========

    pushScope(name = 'anonymous') {
        this.scopeStack.push({ ...this.currentScope });
        this.currentScope = { ...this.currentScope };
        this.log(`➡️  Вход в область: ${name}`);
        this.logScope();
    }

    popScope(name = 'anonymous') {
        if (this.scopeStack.length > 0) {
            this.currentScope = this.scopeStack.pop();
            this.log(`⬅️  Выход из области: ${name}`);
            this.logScope();
        }
    }

    setVariable(name, value, kind = 'var', constFlag = false) {
        this.log(`📝 Установка переменной: ${name} = ${this.formatValue(value)} (${kind}${constFlag ? ', const' : ''})`);
        
        if (this.currentScope[name] !== undefined) {
            this.currentScope[name] = { value, type: 'any', kind, const: constFlag };
            this.log(`  ↳ Обновлена в текущей области`);
            return;
        }
        
        for (let i = this.scopeStack.length - 1; i >= 0; i--) {
            if (this.scopeStack[i][name] !== undefined) {
                this.scopeStack[i][name] = { value, type: 'any', kind, const: constFlag };
                this.log(`  ↳ Обновлена в родительской области (уровень ${i})`);
                return;
            }
        }
        
        this.currentScope[name] = { value, type: 'any', kind, const: constFlag };
        this.log(`  ↳ Создана в текущей области`);
        this.logScope();
    }

    getVariable(name) {
        this.log(`🔍 Поиск переменной: ${name}`);
        
        if (this.currentScope[name] !== undefined) {
            this.log(`  ↳ Найдена в текущей области: ${this.formatValue(this.currentScope[name].value)}`);
            return this.currentScope[name];
        }
        
        for (let i = this.scopeStack.length - 1; i >= 0; i--) {
            if (this.scopeStack[i][name] !== undefined) {
                this.log(`  ↳ Найдена в родительской области (уровень ${i}): ${this.formatValue(this.scopeStack[i][name].value)}`);
                return this.scopeStack[i][name];
            }
        }
        
        if (this.variables[name] !== undefined) {
            this.log(`  ↳ Найдена в глобальной области: ${this.formatValue(this.variables[name].value)}`);
            return this.variables[name];
        }
        
        this.log(`  ❌ Переменная '${name}' не найдена`);
        return null;
    }

    // ========== ГЛАВНЫЙ МЕТОД ==========

    execute() {
        this.log('🚀 Запуск интерпретатора');
        this.log(`📄 AST:`, this.ast);
        
        this.currentScope = this.variables;
        this.log(`🌍 Глобальная область инициализирована`);
        this.logScope();
        
        for (const stmt of this.ast.body) {
            this.log(`📌 Выполнение утверждения: ${stmt.type}`);
            this.executeStatement(stmt);
            if (this.returnValue !== null) {
                this.log(`↩️  Return сработал на уровне программы: ${this.formatValue(this.returnValue)}`);
                break;
            }
        }
        
        this.log(`✅ Программа завершена. Результат: ${this.formatValue(this.returnValue)}`);
        return this.returnValue;
    }

    // ========== ИСПОЛНЕНИЕ УТВЕРЖДЕНИЙ ==========

    executeStatement(stmt) {
        if (!stmt) {
            this.log(`⚠️  Пустое утверждение, пропускаем`);
            return;
        }

        this.log(`▶️  Выполнение: ${stmt.type}`, stmt);

        switch (stmt.type) {
            case 'FlagDeclaration':
                this.flags.add(stmt.name);
                this.log(`🏴 Флаг добавлен: ${stmt.name}`);
                break;

            case 'VariableDeclaration':
                this.executeVariable(stmt);
                break;

            case 'FunctionDeclaration':
                this.executeFunction(stmt);
                break;

            case 'ClassDeclaration':
                this.executeClass(stmt);
                break;

            case 'IfStatement':
                this.executeIf(stmt);
                break;

            case 'MatchStatement':
				this.executeMatch(stmt);
				break;

            case 'WhileStatement':
                this.executeWhile(stmt);
                break;

            case 'ForStatement':
                this.executeFor(stmt);
                break;

            case 'ReturnStatement':
                this.executeReturn(stmt);
                break;

            case 'BreakStatement':
                this.breakFlag = true;
                this.log(`🛑 Break`);
                break;

            case 'PrintStatement':
                this.executePrint(stmt);
                break;

            case 'InputStatement':
                return this.executeInput(stmt);

            case 'BlockStatement':
                this.executeBlock(stmt);
                break;

            case 'AssignmentExpression':
                this.evaluateAssignment(stmt);
                break;

            case 'CallExpression':
                this.callFunction(stmt);
                break;

            case 'MemberCallExpression':
                this.evaluateMemberCall(stmt);
                break;

            case 'MemberExpression':
                this.evaluateMember(stmt);
                break;

			case 'ExpressionStatement':
				this.evaluate(stmt.expression);
				break;

            default:
                if (stmt.type === 'ExpressionStatement') {
                    this.evaluate(stmt.expression);
                } else {
                    const errorMsg = `Неизвестный тип утверждения: ${stmt.type}`;
                    this.logError(errorMsg);
                    throw new Error(errorMsg);
                }
        }
    }

    // ========== ПЕРЕМЕННЫЕ ==========

    executeVariable(stmt) {
		this.log(`📦 Объявление переменной: ${stmt.kind} ${stmt.name}`);
		
		let value = null;
		if (stmt.value) {
			value = this.evaluate(stmt.value);
			this.log(`  ↳ Значение: ${this.formatValue(value)}`);
		} else {
			this.log(`  ↳ Без значения (null)`);
		}

		if (stmt.kind === 'const' && value === null) {
			const errorMsg = `Константа '${stmt.name}' должна иметь значение`;
			this.logError(errorMsg);
			throw new Error(errorMsg);
		}

		// ⭐ ПРОВЕРКА: Флаг Typing — тип обязателен
		if (this.flags.has('Typing')) {
			if (!stmt.varType) {
				const errorMsg = `Флаг Typing активен: необходимо указать тип для переменной '${stmt.name}'`;
				this.logError(errorMsg);
				throw new Error(errorMsg);
			}
			if (stmt.varType === 'any') {
				const errorMsg = `Флаг Typing активен: тип 'any' запрещён. Укажите конкретный тип для '${stmt.name}'`;
				this.logError(errorMsg);
				throw new Error(errorMsg);
			}
		}

		// ⭐ ПРОВЕРКА: Если тип указан — всегда проверяем
		if (stmt.varType && stmt.varType !== 'any' && value !== null) {
			const actualType = this.getType(value);
			
			// ⭐ Запрещаем float → int
			if (actualType === 'float' && stmt.varType === 'int') {
				const errorMsg = `Невозможно присвоить дробное значение (${value}) целочисленной переменной '${stmt.name}'`;
				this.logError(errorMsg);
				throw new Error(errorMsg);
			}
			
			const isCompatible = actualType === stmt.varType || (actualType === 'int' && stmt.varType === 'float'); // только int → float
			if (!isCompatible) {
				const errorMsg = `Тип '${actualType}' не соответствует объявленному '${stmt.varType}' для переменной '${stmt.name}'`;
				this.logError(errorMsg);
				throw new Error(errorMsg);
			}
		}

		this.currentScope[stmt.name] = {
			value: value,
			type: stmt.varType || 'any',
			kind: stmt.kind,
			const: stmt.kind === 'const'
		};
		
		this.log(`  ✅ Переменная создана в текущей области`);
		this.logScope();
	}

    // ========== ОПРЕДЕЛЕНИЕ ТИПОВ ==========

    getType(value) {
		if (value === null) return 'null';
		if (value === undefined) return 'undefined';
		if (typeof value === 'boolean') return 'bool';
		if (typeof value === 'number') {
			return Number.isInteger(value) ? 'int' : 'float';
		}
		if (typeof value === 'string') return 'string';
		if (Array.isArray(value)) return 'array';
		
		// ⭐ ФУНКЦИИ (обычные JS-функции и стрелочные функции KS)
		if (typeof value === 'function') return 'function';
		if (typeof value === 'object' && value !== null && value.params !== undefined) {
			return 'function';
		}
		
		if (typeof value === 'object') return 'object';
		return 'any';
	}

    // ========== ФУНКЦИИ ==========

    executeFunction(stmt) {
        this.log(`📝 Объявление функции: ${stmt.name}`);
        this.log(`  ↳ Параметры:`, stmt.params);
        this.log(`  ↳ Rest-параметр:`, stmt.restParam);
        this.log(`  ↳ Тип возврата: ${stmt.returnType || 'any'}`);
        
        this.functions[stmt.name] = {
            params: stmt.params,
            restParam: stmt.restParam,
            useObjectParams: stmt.useObjectParams,
            returnType: stmt.returnType,
            body: stmt.body,
            closure: { variables: { ...this.currentScope } }
        };
        
        this.log(`  ✅ Функция сохранена`);
    }

    // ========== КЛАССЫ ==========

    executeClass(stmt) {
        this.log(`📚 Объявление класса: ${stmt.name}`);
        this.log(`  ↳ Родитель: ${stmt.superClass || 'нет'}`);
        this.log(`  ↳ Методы: ${stmt.methods.length}`);
        
        this.classes[stmt.name] = {
            superClass: stmt.superClass,
            properties: stmt.properties,
            staticProperties: stmt.staticProperties,
            methods: stmt.methods
        };
        
        this.log(`  ✅ Класс сохранён`);
    }

    // ========== IF-ELIF-ELSE ==========

    executeIf(stmt) {
        this.log(`🔀 If-условие`);
        
        const condition = this.evaluate(stmt.condition);
        this.log(`  ↳ Условие: ${this.formatValue(condition)} -> ${this.isTruthy(condition) ? 'true' : 'false'}`);
        
        if (this.isTruthy(condition)) {
            this.log(`  ↳ Ветка then`);
            this.executeBlock(stmt.thenBranch);
            return;
        }

        for (let i = 0; i < stmt.elifBranches.length; i++) {
            const elif = stmt.elifBranches[i];
            const elifCondition = this.evaluate(elif.condition);
            this.log(`  ↳ Elif ${i + 1}: ${this.formatValue(elifCondition)} -> ${this.isTruthy(elifCondition) ? 'true' : 'false'}`);
            
            if (this.isTruthy(elifCondition)) {
                this.log(`  ↳ Ветка elif ${i + 1}`);
                this.executeBlock(elif.body);
                return;
            }
        }

        if (stmt.elseBranch) {
            this.log(`  ↳ Ветка else`);
            this.executeBlock(stmt.elseBranch);
        } else {
            this.log(`  ↳ Нет подходящей ветки`);
        }
    }

    // ========== SWITCH ==========

    executeMatch(stmt) {
		const value = this.evaluate(stmt.value);
		this.log(`🔀 Match: ${this.formatValue(value)}`);

		for (let i = 0; i < stmt.cases.length; i++) {
			const case_ = stmt.cases[i];
			const caseValue = this.evaluate(case_.value);
			this.log(`  ↳ Case ${i + 1}: ${this.formatValue(caseValue)}`);
			
			if (this.isEqual(value, caseValue)) {
				this.log(`  ↳ Совпадение!`);
				this.executeBlock(case_.body);
				return;
			}
		}

		if (stmt.defaultCase) {
			this.log(`  ↳ Default`);
			this.executeBlock(stmt.defaultCase);
		} else {
			this.log(`  ↳ Нет совпадений и default`);
		}
	}

    // ========== WHILE ==========

    executeWhile(stmt) {
        this.log(`🔄 While-цикл`);
        let iterations = 0;
        
        while (this.isTruthy(this.evaluate(stmt.condition))) {
            iterations++;
            this.log(`  ↳ Итерация ${iterations}`);
            this.executeBlock(stmt.body);
            
            if (this.breakFlag) {
                this.log(`  ↳ Break!`);
                this.breakFlag = false;
                break;
            }
            if (this.returnValue !== null) {
                this.log(`  ↳ Return!`);
                break;
            }
        }
        
        this.log(`  ✅ Цикл завершён (${iterations} итераций)`);
    }

    // ========== FOR ==========

    executeFor(stmt) {
        this.log(`🔄 For-цикл: ${stmt.variable} in ...`);
        
        const collection = this.evaluate(stmt.collection);
        this.log(`  ↳ Коллекция: ${this.formatValue(collection)}`);

        if (collection === null || collection === undefined) {
            this.log(`  ↳ Коллекция пуста, пропускаем`);
            return;
        }

        if (!Array.isArray(collection)) {
            const errorMsg = `Ожидался массив, получен: ${typeof collection}`;
            this.logError(errorMsg);
            throw new Error(errorMsg);
        }

        this.log(`  ↳ Размер коллекции: ${collection.length}`);
        this.pushScope(`for (${stmt.variable})`);

        try {
            let iterations = 0;
            for (const item of collection) {
                iterations++;
                this.log(`  ↳ Итерация ${iterations}: ${stmt.variable} = ${this.formatValue(item)}`);
                
                this.currentScope[stmt.variable] = {
                    value: item,
                    type: 'any',
                    kind: 'var',
                    const: false
                };
                
                this.executeBlock(stmt.body);
                
                if (this.breakFlag) {
                    this.log(`  ↳ Break!`);
                    this.breakFlag = false;
                    break;
                }
                if (this.returnValue !== null) {
                    this.log(`  ↳ Return!`);
                    break;
                }
            }
            this.log(`  ✅ Цикл завершён (${iterations} итераций)`);
        } finally {
            this.popScope(`for (${stmt.variable})`);
        }
    }

    // ========== RETURN ==========

    executeReturn(stmt) {
        const value = stmt.value ? this.evaluate(stmt.value) : null;
        this.log(`↩️  Return: ${this.formatValue(value)}`);
        this.returnValue = value;
    }

    // ========== PRINT ==========

    executePrint(stmt) {
        const value = this.evaluate(stmt.value);
        this.log(`🖨️  Print: ${this.formatValue(value)}`);
        
        if (!this.flags.has('Console')) {
            throw new Error('Флаг Console не установлен. Добавьте "flag Console" в начало файла.');
        }
        
        if (this.console) {
            this.console.print(value);
        } else {
            console.log(value);
        }
    }

    // ========== INPUT ==========

    executeInput(stmt) {
        const promptText = stmt.value ? this.evaluate(stmt.value) : '';
        this.log(`⌨️  Input: ${this.formatValue(promptText)}`);
        
        if (!this.flags.has('Console')) {
            throw new Error('Флаг Console не установлен. Добавьте "flag Console" в начало файла.');
        }
        
        if (this.console) {
            return this.console.input(promptText);
        }
        
        return prompt(promptText) || '';
    }

    // ========== БЛОКИ ==========

    executeBlock(stmt) {
        if (!stmt || !stmt.body) {
            this.log(`⚠️  Пустой блок`);
            return;
        }

        this.log(`📦 Блок из ${stmt.body.length} утверждений`);
        this.pushScope('block');

        try {
            for (const statement of stmt.body) {
                this.executeStatement(statement);
                if (this.returnValue !== null || this.breakFlag) {
                    this.log(`  ↳ Прерывание выполнения блока`);
                    break;
                }
            }
        } finally {
            this.popScope('block');
        }
    }

    // ========== ВЫЧИСЛЕНИЕ ВЫРАЖЕНИЙ ==========

    evaluate(expr) {
        if (!expr) {
            this.log(`⚠️  Пустое выражение, возвращаем null`);
            return null;
        }

        this.log(`🔢 Вычисление выражения: ${expr.type}`, expr);

        let result;

        switch (expr.type) {
            case 'NumberLiteral':
                result = expr.value;
                this.log(`  ↳ Число: ${result}`);
                break;

            case 'StringLiteral':
                result = expr.value;
                this.log(`  ↳ Строка: "${result}"`);
                break;

            case 'Identifier': {
                const varData = this.getVariable(expr.name);
                if (varData) {
                    result = varData.value;
                    this.log(`  ↳ Переменная: ${expr.name} = ${this.formatValue(result)}`);
                    break;
                }
                if (this.functions[expr.name]) {
                    result = this.functions[expr.name];
                    this.log(`  ↳ Функция: ${expr.name}`);
                    break;
                }
                if (this.classes[expr.name]) {
                    result = this.classes[expr.name];
                    this.log(`  ↳ Класс: ${expr.name}`);
                    break;
                }
                // ⭐ MATH — ТОЛЬКО ЕСЛИ ЕСТЬ ФЛАГ
                if (this.flags.has('Math') && expr.name === 'Math') {
                    result = this.mathFunctions;
                    this.log(`  ↳ Встроенный объект: Math`);
                    break;
                }
                if (this.flags.has('Console') && expr.name === 'Console') {
                    result = this.console;
                    this.log(`  ↳ Встроенный объект: Console`);
                    break;
                }
                const errorMsg = `Переменная '${expr.name}' не определена`;
                this.logError(errorMsg);
                throw new Error(errorMsg);
            }

            case 'BinaryExpression':
                result = this.evaluateBinary(expr);
                break;

            case 'UnaryExpression':
                result = this.evaluateUnary(expr);
                break;

            case 'AssignmentExpression':
                result = this.evaluateAssignment(expr);
                break;

            case 'ArrayLiteral':
                result = expr.elements.map(el => this.evaluate(el));
                this.log(`  ↳ Массив: [${result.map(v => this.formatValue(v)).join(', ')}]`);
                break;

            case 'ObjectLiteral': {
                const obj = {};
                for (const prop of expr.properties) {
                    obj[prop.key] = this.evaluate(prop.value);
                }
                result = obj;
                this.log(`  ↳ Объект:`, obj);
                break;
            }

            case 'CallExpression':
                result = this.callFunction(expr);
                break;

            case 'MemberCallExpression':
                result = this.evaluateMemberCall(expr);
                break;

            case 'MemberExpression':
                result = this.evaluateMember(expr);
                break;

            case 'ThisExpression':
                result = this.currentThis;
                this.log(`  ↳ this: ${this.formatValue(result)}`);
                break;

            case 'NewExpression':
                result = this.instantiateClass(expr);
                break;

			case 'TernaryExpression':
				const condition = this.evaluate(expr.condition);
				result = this.isTruthy(condition) 
					? this.evaluate(expr.then) 
					: this.evaluate(expr.else);
				this.log(`  ↳ Тернарный оператор: ${this.formatValue(condition)} ? ${this.formatValue(result)}`);
				break;

			case 'FunctionDeclaration':
				// Сохраняем функцию как значение (для присвоения в переменную)
				const funcObj = {
					params: expr.params,
					restParam: expr.restParam,
					useObjectParams: expr.useObjectParams,
					returnType: expr.returnType,
					body: expr.body,
					isArrow: expr.isArrow || false,
					closure: { variables: { ...this.currentScope } }
				};
				result = funcObj;
				this.log(`  ↳ Стрелочная функция: ${expr.params.map(p => p.name).join(', ')}`);
				break;

            default:
                const errorMsg = `Неизвестный тип выражения: ${expr.type}`;
                this.logError(errorMsg);
                throw new Error(errorMsg);
        }

        this.log(`  ✅ Результат: ${this.formatValue(result)}`);
        return result;
    }

    // ========== MEMBER EXPRESSION ==========

    evaluateMember(expr) {
        const obj = this.evaluate(expr.object);
        if (obj === null || obj === undefined) {
            throw new Error(`Объект '${expr.object.name}' не определён`);
        }
        const result = obj[expr.property];
        this.log(`  ↳ Свойство: ${expr.object.name}.${expr.property} = ${this.formatValue(result)}`);
        return result;
    }

    evaluateMemberCall(expr) {
        this.log(`🔢 Вызов метода: ${expr.object.name}.${expr.property}()`);
        
        const obj = this.evaluate(expr.object);
        
        if (obj === null || obj === undefined) {
            throw new Error(`Объект '${expr.object.name}' не определён`);
        }
        
        const method = obj[expr.property];
        if (typeof method !== 'function') {
            throw new Error(`Метод '${expr.property}' не найден в объекте '${expr.object.name}'`);
        }
        
        const args = expr.arguments.map(arg => this.evaluate(arg));
        const result = method.apply(obj, args);
        
        this.log(`  ✅ Результат: ${this.formatValue(result)}`);
        return result;
    }

    // ========== БИНАРНЫЕ ВЫРАЖЕНИЯ ==========

    evaluateBinary(expr) {
        this.log(`🔢 Бинарная операция: ${expr.operator}`);
        const left = this.evaluate(expr.left);
        const right = this.evaluate(expr.right);
        this.log(`  ↳ Лево: ${this.formatValue(left)}, Право: ${this.formatValue(right)}`);

        let result;

        switch (expr.operator) {
            case '+': result = left + right; break;
            case '-': result = left - right; break;
            case '*': result = left * right; break;
            case '/': 
                if (right === 0) {
                    const errorMsg = 'Деление на ноль';
                    this.logError(errorMsg);
                    throw new Error(errorMsg);
                }
                result = left / right;
                break;
            case '%': result = left % right; break;
            case '**': result = Math.pow(left, right); break;
            case '==': result = this.isEqual(left, right); break;
            case '!=': result = !this.isEqual(left, right); break;
            case '<': result = left < right; break;
            case '>': result = left > right; break;
            case '<=': result = left <= right; break;
            case '>=': result = left >= right; break;
            case 'and': result = this.isTruthy(left) && this.isTruthy(right); break;
            case 'or': result = this.isTruthy(left) || this.isTruthy(right); break;
            default:
                const errorMsg = `Неизвестный оператор: ${expr.operator}`;
                this.logError(errorMsg);
                throw new Error(errorMsg);
        }

        this.log(`  ✅ Результат: ${this.formatValue(result)}`);
        return result;
    }

    // ========== УНАРНЫЕ ВЫРАЖЕНИЯ ==========

    evaluateUnary(expr) {
        this.log(`🔢 Унарная операция: ${expr.operator}`);
        const operand = this.evaluate(expr.operand);
        this.log(`  ↳ Операнд: ${this.formatValue(operand)}`);

        let result;

        switch (expr.operator) {
            case '-': result = -operand; break;
            case 'not': result = !this.isTruthy(operand); break;
            case '++': result = operand + 1; break;
            case '--': result = operand - 1; break;
            default:
                const errorMsg = `Неизвестный унарный оператор: ${expr.operator}`;
                this.logError(errorMsg);
                throw new Error(errorMsg);
        }

        this.log(`  ✅ Результат: ${this.formatValue(result)}`);
        return result;
    }

    // ========== ПРИСВОЕНИЕ ==========

    evaluateAssignment(expr) {
		this.log(`📝 Присвоение`);
		const value = this.evaluate(expr.right);
		this.log(`  ↳ Значение: ${this.formatValue(value)}`);
		
		if (expr.left.type === 'Identifier') {
			const name = expr.left.name;
			const varData = this.getVariable(name);
			
			if (!varData) {
				// Если переменной нет — создаём её (как var)
				this.setVariable(name, value, 'var', false);
				return value;
			}
			
			if (varData.const) {
				const errorMsg = `Нельзя изменить константу '${name}'`;
				this.logError(errorMsg);
				throw new Error(errorMsg);
			}
			
			// ⭐ ПРОВЕРКА ТИПА ПРИ ПРИСВОЕНИИ
			if (varData.type && varData.type !== 'any') {
				const actualType = this.getType(value);
				const isCompatible = actualType === varData.type || 
									(actualType === 'int' && varData.type === 'float'); // int → float разрешён
				if (!isCompatible) {
					const errorMsg = `Тип '${actualType}' не соответствует объявленному '${varData.type}' для переменной '${name}'`;
					this.logError(errorMsg);
					throw new Error(errorMsg);
				}
			}
			
			this.setVariable(name, value, varData.kind, varData.const);
			return value;
		}
		
		const errorMsg = `Нельзя присвоить значение этому выражению`;
		this.logError(errorMsg);
		throw new Error(errorMsg);
	}

    // ========== ВЫЗОВ ФУНКЦИЙ ==========

    callFunction(expr) {
		this.log(`📞 Вызов функции: ${expr.name}`);
		this.log(`  ↳ Аргументы:`, expr.arguments);

		if (expr.name === 'print') {
			const tempStmt = {
				type: 'PrintStatement',
				value: expr.arguments.length > 0 ? expr.arguments[0] : { type: 'StringLiteral', value: '' }
			};
			this.executePrint(tempStmt);
			return;
		}

		if (expr.name === 'input') {
			const tempStmt = {
				type: 'InputStatement',
				value: expr.arguments.length > 0 ? expr.arguments[0] : { type: 'StringLiteral', value: '' }
			};
			return this.executeInput(tempStmt);
		}

		const varData = this.getVariable(expr.name);
		if (varData && typeof varData.value === 'object' && varData.value !== null && varData.value.params) {
			// Это стрелочная функция, сохранённая в переменной
			const func = varData.value;
			const args = expr.arguments.map(arg => this.evaluate(arg));
			
			// Проверяем типы параметров (как в обычной функции)
			if (func.params && func.params.length > 0) {
				for (let i = 0; i < func.params.length && i < args.length; i++) {
					const param = func.params[i];
					const argValue = args[i];
					if (param.type && param.type !== 'any') {
						const actualType = this.getType(argValue);
						const isCompatible = actualType === param.type || 
											(actualType === 'int' && param.type === 'float');
						if (!isCompatible) {
							const errorMsg = `Аргумент ${i + 1} для параметра '${param.name}' имеет тип '${actualType}', ожидался '${param.type}'`;
							this.logError(errorMsg);
							throw new Error(errorMsg);
						}
					}
				}
			}
			
			this.pushScope(`arrow function`);
			
			try {
				let paramIndex = 0;
				for (const param of func.params) {
					if (paramIndex < args.length) {
						this.currentScope[param.name] = { value: args[paramIndex], type: 'any', kind: 'var', const: false };
						paramIndex++;
					} else if (param.default !== null) {
						const defaultVal = this.evaluate(param.default);
						this.currentScope[param.name] = { value: defaultVal, type: 'any', kind: 'var', const: false };
					} else {
						const errorMsg = `Обязательный параметр '${param.name}' не передан`;
						this.logError(errorMsg);
						throw new Error(errorMsg);
					}
				}
				
				if (func.restParam) {
					const restArgs = args.slice(paramIndex);
					this.currentScope[func.restParam.name] = {
						value: restArgs.length > 0 ? restArgs : [],
						type: 'any',
						kind: 'var',
						const: false
					};
				}
				
				this.returnValue = null;
				this.executeBlock(func.body);
				
				const result = this.returnValue;
				this.returnValue = null;
				return result;
			} finally {
				this.popScope(`arrow function`);
			}
		}

		const func = this.functions[expr.name];
		if (!func) {
			const errorMsg = `Функция '${expr.name}' не определена`;
			this.logError(errorMsg);
			throw new Error(errorMsg);
		}

		const args = expr.arguments.map(arg => this.evaluate(arg));
		this.log(`  ↳ Вычисленные аргументы:`, args);
		this.log(`  ↳ Параметры:`, func.params);
		this.log(`  ↳ Rest-параметр:`, func.restParam);

		// ⭐ ПРОВЕРКА ТИПОВ ПАРАМЕТРОВ
		if (func.params && func.params.length > 0) {
			// Проверяем, что количество аргументов соответствует (если не rest)
			if (!func.restParam && args.length !== func.params.length) {
				const errorMsg = `Функция '${expr.name}' ожидает ${func.params.length} аргументов, получено ${args.length}`;
				this.logError(errorMsg);
				throw new Error(errorMsg);
			}

			// Проверяем типы для обычных параметров (не rest)
			for (let i = 0; i < func.params.length && i < args.length; i++) {
				const param = func.params[i];
				const argValue = args[i];
				
				// Если у параметра есть тип — проверяем
				if (param.type && param.type !== 'any') {
					const actualType = this.getType(argValue);
					const isCompatible = actualType === param.type || 
										(actualType === 'int' && param.type === 'float'); // int → float разрешён
					if (!isCompatible) {
						const errorMsg = `Аргумент ${i + 1} для параметра '${param.name}' имеет тип '${actualType}', ожидался '${param.type}'`;
						this.logError(errorMsg);
						throw new Error(errorMsg);
					}
				}
			}
		}

		// ⭐ Флаг Typing: проверяем, что все параметры имеют тип
		if (this.flags.has('Typing')) {
			for (const param of func.params) {
				if (!param.type) {
					const errorMsg = `Флаг Typing активен: параметр '${param.name}' в функции '${expr.name}' должен иметь тип`;
					this.logError(errorMsg);
					throw new Error(errorMsg);
				}
				if (param.type === 'any') {
					const errorMsg = `Флаг Typing активен: тип 'any' запрещён для параметра '${param.name}' в функции '${expr.name}'`;
					this.logError(errorMsg);
					throw new Error(errorMsg);
				}
			}
		}

		this.pushScope(`function ${expr.name}`);

		try {
			// ... остальной код (передача параметров, выполнение тела)
			if (func.useObjectParams) {
				const obj = args[0] || {};
				for (const param of func.params) {
					if (obj[param.name] !== undefined) {
						this.currentScope[param.name] = { value: obj[param.name], type: 'any', kind: 'var', const: false };
						this.log(`  ↳ Параметр ${param.name} = ${this.formatValue(obj[param.name])} (из объекта)`);
					} else if (param.default !== null) {
						const defaultVal = this.evaluate(param.default);
						this.currentScope[param.name] = { value: defaultVal, type: 'any', kind: 'var', const: false };
						this.log(`  ↳ Параметр ${param.name} = ${this.formatValue(defaultVal)} (дефолт)`);
					} else {
						const errorMsg = `Обязательный параметр '${param.name}' не передан`;
						this.logError(errorMsg);
						throw new Error(errorMsg);
					}
				}
			} else {
				let paramIndex = 0;
				for (const param of func.params) {
					if (paramIndex < args.length) {
						this.currentScope[param.name] = { value: args[paramIndex], type: 'any', kind: 'var', const: false };
						this.log(`  ↳ Параметр ${param.name} = ${this.formatValue(args[paramIndex])} (позиционный)`);
						paramIndex++;
					} else if (param.default !== null) {
						const defaultVal = this.evaluate(param.default);
						this.currentScope[param.name] = { value: defaultVal, type: 'any', kind: 'var', const: false };
						this.log(`  ↳ Параметр ${param.name} = ${this.formatValue(defaultVal)} (дефолт)`);
					} else {
						const errorMsg = `Обязательный параметр '${param.name}' не передан`;
						this.logError(errorMsg);
						throw new Error(errorMsg);
					}
				}

				if (func.restParam) {
					const restArgs = args.slice(paramIndex);
					this.currentScope[func.restParam.name] = {
						value: restArgs.length > 0 ? restArgs : [],
						type: 'any',
						kind: 'var',
						const: false
					};
					this.log(`  ↳ Rest-параметр ${func.restParam.name} = [${restArgs.map(v => this.formatValue(v)).join(', ')}]`);
				}
			}

			this.log(`  ↳ Область функции:`, this.currentScope);
			
			this.returnValue = null;
			this.executeBlock(func.body);

			const result = this.returnValue;
			this.returnValue = null;
			
			this.log(`  ✅ Функция вернула: ${this.formatValue(result)}`);
			return result;

		} finally {
			this.popScope(`function ${expr.name}`);
		}
	}

    // ========== СОЗДАНИЕ ОБЪЕКТОВ ==========

    instantiateClass(expr) {
        this.log(`🏗️  Создание объекта класса: ${expr.className}`);
        this.log(`  ↳ Аргументы:`, expr.arguments);

        const classDef = this.classes[expr.className];
        if (!classDef) {
            const errorMsg = `Класс '${expr.className}' не определён`;
            this.logError(errorMsg);
            throw new Error(errorMsg);
        }

        const instance = {};
        const args = expr.arguments.map(arg => this.evaluate(arg));
        this.log(`  ↳ Вычисленные аргументы:`, args);

        const savedThis = this.currentThis;
        this.currentThis = instance;

        const initMethod = classDef.methods.find(m => m.name === 'init');
        if (initMethod) {
            this.log(`  ↳ Вызов конструктора init`);
            this.pushScope(`constructor ${expr.className}`);
            
            try {
                if (initMethod.useObjectParams) {
                    const obj = args[0] || {};
                    for (const param of initMethod.params) {
                        if (obj[param.name] !== undefined) {
                            this.currentScope[param.name] = { value: obj[param.name], type: 'any', kind: 'var', const: false };
                        } else if (param.default !== null) {
                            this.currentScope[param.name] = { value: this.evaluate(param.default), type: 'any', kind: 'var', const: false };
                        } else {
                            const errorMsg = `Обязательный параметр '${param.name}' не передан`;
                            this.logError(errorMsg);
                            throw new Error(errorMsg);
                        }
                    }
                } else {
                    for (let i = 0; i < initMethod.params.length; i++) {
                        const param = initMethod.params[i];
                        if (i < args.length) {
                            this.currentScope[param.name] = { value: args[i], type: 'any', kind: 'var', const: false };
                        } else if (param.default !== null) {
                            this.currentScope[param.name] = { value: this.evaluate(param.default), type: 'any', kind: 'var', const: false };
                        } else {
                            const errorMsg = `Обязательный параметр '${param.name}' не передан`;
                            this.logError(errorMsg);
                            throw new Error(errorMsg);
                        }
                    }
                }

                this.returnValue = null;
                this.executeBlock(initMethod.body);
            } finally {
                this.popScope(`constructor ${expr.className}`);
            }
        } else {
            this.log(`  ↳ Нет конструктора`);
        }

        for (const method of classDef.methods) {
            if (method.name !== 'init') {
                instance[method.name] = (...methodArgs) => {
                    const savedThis = this.currentThis;
                    this.currentThis = instance;

                    try {
                        const result = this.callFunction({
                            name: '___method___',
                            arguments: methodArgs.map(arg => ({ type: 'Literal', value: arg }))
                        });
                        return result;
                    } finally {
                        this.currentThis = savedThis;
                    }
                };
            }
        }

        this.currentThis = savedThis;
        this.log(`  ✅ Объект создан:`, instance);
        return instance;
    }

    // ========== ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ==========

    isTruthy(value) {
        if (value === null || value === undefined) return false;
        if (typeof value === 'boolean') return value;
        if (typeof value === 'number') return value !== 0;
        if (typeof value === 'string') return value.length > 0;
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'object') return Object.keys(value).length > 0;
        return true;
    }

    isEqual(a, b) {
        if (a === b) return true;
        if (typeof a === 'number' && typeof b === 'number' && isNaN(a) && isNaN(b)) return true;
        if (typeof a === 'object' && typeof b === 'object') {
            return JSON.stringify(a) === JSON.stringify(b);
        }
        return false;
    }

    formatValue(value) {
        if (value === null) return 'null';
        if (value === undefined) return 'undefined';
        if (typeof value === 'string') return `"${value}"`;
        if (typeof value === 'object') return JSON.stringify(value);
        return String(value);
    }
}
