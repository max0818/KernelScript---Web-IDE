// 5_Statements.js — ВЫПОЛНЕНИЕ УТВЕРЖДЕНИЙ

class StatementExecutor extends BaseInterpreter {
    constructor() {
        super();
        this.expressionExecutor = new ExpressionExecutor();
    }

    // ========== ТОЧКА ВХОДА ==========
    execute(stmt) {
        if (!stmt) {
            this.log('⚠️ Пустое утверждение, пропускаем');
            return;
        }

        this.log(`▶️  Выполнение утверждения: ${stmt.type}`, stmt);

        switch (stmt.type) {
            case 'Program':
                this.executeProgram(stmt);
                break;

            case 'FlagDeclaration':
                this.executeFlag(stmt);
                break;

            case 'VariableDeclaration':
                this.executeVariable(stmt);
                break;

            case 'FunctionDeclaration':
                this.executeFunctionDeclaration(stmt);
                break;

            case 'ClassDeclaration':
                this.executeClassDeclaration(stmt);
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

            case 'ReturnStatement':
                this.executeReturn(stmt);
                break;

            case 'BreakStatement':
                this.executeBreak(stmt);
                break;

            case 'BlockStatement':
                this.executeBlock(stmt);
                break;

            case 'ExpressionStatement':
                this.executeExpression(stmt);
                break;

            default:
                this.logError(`Неизвестный тип утверждения: ${stmt.type}`);
                throw new Error(`Неизвестный тип утверждения: ${stmt.type}`);
        }
    }

    // ========== ПРОГРАММА ==========
    executeProgram(stmt) {
        this.log(`📄 Выполнение программы (${stmt.body.length} утверждений)`);
        
        for (const s of stmt.body) {
            this.execute(s);
            
            // Проверяем, не было ли return или break
            if (this.hasReturn() || this.isBreak()) {
                break;
            }
        }
    }

    // ========== ФЛАГ ==========
    executeFlag(stmt) {
        this.log(`🏴 Установка флага: ${stmt.name}`);
        this.addFlag(stmt.name);
        
        // Если это флаг Console — добавляем методы в окружение
        if (stmt.name === 'Console') {
            this.log(`  ↳ Активация Console`);
        }
        if (stmt.name === 'Math') {
            this.log(`  ↳ Активация Math`);
        }
        if (stmt.name === 'Typing') {
            this.log(`  ↳ Активация Typing (строгая типизация)`);
        }
    }

    // ========== ПЕРЕМЕННАЯ ==========
    executeVariable(stmt) {
        this.log(`📦 Объявление переменной: ${stmt.kind} ${stmt.name}${stmt.varType ? ': ' + stmt.varType : ''}`);

		// ⭐ ПРОВЕРЯЕМ ТИП МАССИВА
		if (stmt.varType === 'array' && stmt.arrayElementType) {
			this.log(`  ↳ Тип элементов массива: ${stmt.arrayElementType}`);
		}
        
        // Проверяем Typing
        if (this.hasFlag('Typing')) {
            TypeSystem.checkTypingRequired(
                true,
                stmt.varType,
                stmt.name,
                'объявление переменной'
            );
        }

        let value = null;
        if (stmt.value) {
            value = this.expressionExecutor.evaluate(stmt.value);
            this.log(`  ↳ Значение: ${this.formatValue(value)}`);
        }

        // Проверяем тип
        if (stmt.varType && stmt.varType !== 'any' && value !== null) {
            TypeSystem.checkType(value, stmt.varType, `объявление переменной '${stmt.name}'`);
        }

        // Объявляем переменную
        this.env.declare(
            stmt.name,
            value,
            stmt.varType || 'any',
            stmt.kind || 'var',
            stmt.kind === 'const'
        );
    }

    // ========== ФУНКЦИЯ ==========
    executeFunctionDeclaration(stmt) {
        this.log(`📝 Объявление функции: ${stmt.name || 'anonymous'}`);
        this.log(`  ↳ Параметры: ${stmt.params.map(p => p.name).join(', ')}`);
        this.log(`  ↳ Тип возврата: ${stmt.returnType || 'any'}`);
        
        const func = {
            name: stmt.name,
            params: stmt.params || [],
            restParam: stmt.restParam || null,
            returnType: stmt.returnType || 'any',
            body: stmt.body,
            isArrow: stmt.isArrow || false,
            closure: { env: this.env }
        };
        
        if (stmt.name) {
            this.env.declareFunction(stmt.name, func);
        }
        
        // Если это стрелочная функция, возвращаем её как значение
        if (stmt.isArrow) {
            return func;
        }
    }

    // ========== КЛАСС ==========
    executeClassDeclaration(stmt) {
        this.log(`📚 Объявление класса: ${stmt.name}`);
        this.log(`  ↳ Родитель: ${stmt.superClass || 'нет'}`);
        this.log(`  ↳ Поля: ${stmt.properties.length}`);
        this.log(`  ↳ Методы: ${stmt.methods.length}`);
        
        const classDef = {
            name: stmt.name,
            superClass: stmt.superClass,
            properties: stmt.properties || [],
            staticProperties: stmt.staticProperties || [],
            methods: stmt.methods || [],
            constructor: stmt.constructor || null
        };
        
        // Создаём методы с привязкой к окружению
        if (classDef.methods) {
            classDef.methods = classDef.methods.map(method => {
                return {
                    ...method,
                    closure: { env: this.env }
                };
            });
        }
        
        // Сохраняем конструктор
        if (classDef.constructor) {
            classDef.constructor = {
                ...classDef.constructor,
                closure: { env: this.env }
            };
        }

		// ⭐ СОЗДАЁМ ОБЪЕКТ КЛАССА В ОКРУЖЕНИИ
		const classObject = {};
		
		// Добавляем статические поля
		for (const prop of classDef.staticProperties || []) {
			if (prop.type === 'FieldDeclaration') {
				let value = prop.value ? this.expressionExecutor.evaluate(prop.value) : null;
				classObject[prop.name] = value;
			}
		}

		// Добавляем статические методы
		for (const prop of classDef.staticProperties || []) {
			if (prop.type === 'MethodDeclaration') {
				classObject[prop.name] = (...args) => {
					// Вызов статического метода
					const classExecutor = new ClassExecutor();
					return classExecutor.callStaticMethod(stmt.name, prop.name, args);
				};
			}
		}

		// ⭐ СОХРАНЯЕМ ОБЪЕКТ КЛАССА В ОКРУЖЕНИИ
		this.env.declare(
			stmt.name,
			classObject,
			'object',
			'var',
			false
		);
        
        this.env.declareClass(stmt.name, classDef);
    }

    // ========== IF / ELIF / ELSE ==========
    executeIf(stmt) {
        this.log(`🔀 If-условие`);
        
        // Вычисляем условие
        const condition = this.expressionExecutor.evaluate(stmt.condition);
        this.log(`  ↳ Условие: ${this.formatValue(condition)} → ${this.isTruthy(condition) ? 'true' : 'false'}`);
        
        if (this.isTruthy(condition)) {
            this.log(`  ↳ Ветка then`);
            this.execute(stmt.thenBranch);
            return;
        }

        // Проверяем elif
        for (let i = 0; i < stmt.elifBranches.length; i++) {
            const elif = stmt.elifBranches[i];
            const elifCondition = this.expressionExecutor.evaluate(elif.condition);
            this.log(`  ↳ Elif ${i + 1}: ${this.formatValue(elifCondition)} → ${this.isTruthy(elifCondition) ? 'true' : 'false'}`);
            
            if (this.isTruthy(elifCondition)) {
                this.log(`  ↳ Ветка elif ${i + 1}`);
                this.execute(elif.body);
                return;
            }
        }

        // Проверяем else
        if (stmt.elseBranch) {
            this.log(`  ↳ Ветка else`);
            this.execute(stmt.elseBranch);
        } else {
            this.log(`  ↳ Нет подходящей ветки`);
        }
    }

    // ========== MATCH / CASE ==========
    executeMatch(stmt) {
        this.log(`🔀 Match-условие`);
        
        const value = this.expressionExecutor.evaluate(stmt.value);
        this.log(`  ↳ Значение: ${this.formatValue(value)}`);

        // Проверяем case'ы
        for (let i = 0; i < stmt.cases.length; i++) {
            const caseStmt = stmt.cases[i];
            const caseValue = this.expressionExecutor.evaluate(caseStmt.value);
            this.log(`  ↳ Case ${i + 1}: ${this.formatValue(caseValue)}`);
            
            if (this.isEqual(value, caseValue)) {
                this.log(`  ↳ Совпадение!`);
                this.execute(caseStmt.body);
                return;
            }
        }

        // Проверяем default
        if (stmt.defaultCase) {
            this.log(`  ↳ Default`);
            this.execute(stmt.defaultCase);
        } else {
            this.log(`  ↳ Нет совпадений`);
        }
    }

    // ========== WHILE ==========
    executeWhile(stmt) {
        this.log(`🔄 While-цикл`);
        
        let iterations = 0;
        const maxIterations = 10000; // Защита от бесконечного цикла
        
        while (this.isTruthy(this.expressionExecutor.evaluate(stmt.condition))) {
            iterations++;
            if (iterations > maxIterations) {
                throw new Error(`Превышено максимальное количество итераций цикла (${maxIterations})`);
            }
            
            this.log(`  ↳ Итерация ${iterations}`);
            this.execute(stmt.body);
            
            // Проверяем break
            if (this.isBreak()) {
                this.log(`  ↳ Break!`);
                this.clearBreak();
                break;
            }
            
            // Проверяем return
            if (this.hasReturn()) {
                this.log(`  ↳ Return!`);
                break;
            }
        }
        
        this.log(`  ✅ Цикл завершён (${iterations} итераций)`);
    }

    // ========== RETURN ==========
    executeReturn(stmt) {
        let value = null;
        if (stmt.value) {
            value = this.expressionExecutor.evaluate(stmt.value);
        }
        this.log(`↩️  Return: ${this.formatValue(value)}`);
        this.setReturn(value);
    }

    // ========== BREAK ==========
    executeBreak(stmt) {
        this.log(`🛑 Break`);
        this.setBreak();
    }

    // ========== БЛОК ==========
    executeBlock(stmt) {
        this.log(`📦 Блок (${stmt.body?.length || 0} утверждений)`);
        
        // Создаём новое окружение для блока
        const oldEnv = this.env;
        const blockEnv = oldEnv.createChild();
        this.env = blockEnv;
        this.pushCall({ name: 'block' });
        
        try {
            for (const s of stmt.body || []) {
                this.execute(s);
                
                // Проверяем, не было ли return или break
                if (this.hasReturn() || this.isBreak()) {
                    this.log(`  ↳ Прерывание выполнения блока`);
                    break;
                }
            }
        } finally {
            this.env = oldEnv;
            this.popCall();
        }
    }

    // ========== ВЫРАЖЕНИЕ ==========
    executeExpression(stmt) {
        this.log(`📝 Выполнение выражения`);
        const result = this.expressionExecutor.evaluate(stmt.expression);
        if (result !== undefined && result !== null) {
            this.log(`  ↳ Результат: ${this.formatValue(result)}`);
        }
        return result;
    }
}
