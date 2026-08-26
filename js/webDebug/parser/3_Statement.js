// 3_Statement.js — Парсинг утверждений (независимый модуль)
// Использует PositionManager и ExpressionParser

class StatementParser extends BaseParser {
    constructor() {
        super();
        this.expressionParser = new ExpressionParser();
    }

    // ========== ТОЧКА ВХОДА ==========
    parseStatement() {
        this.skipComments();
        const token = this.peek();
        
        if (!token) return null;

        // === ФЛАГ ===
        if (token.type === 'FLAG') {
            return this.parseFlag();
        }

        // === ПЕРЕМЕННЫЕ ===
        if (token.type === 'VAR' || token.type === 'CONST') {
            return this.parseVariable();
        }

        // === ФУНКЦИИ (ОБЫЧНЫЕ) ===
        if (token.type === 'FN' && this.peekNext()?.type === 'IDENTIFIER') {
            const functionParser = new FunctionParser();
            return functionParser.parseFunction();
        }

        // === КЛАССЫ ===
        if (token.type === 'CLASS') {
            const classParser = new ClassParser();
            return classParser.parseClass();
        }

        // === УПРАВЛЕНИЕ ===
        if (['IF', 'ELIF', 'ELSE', 'MATCH', 'WHILE', 'FOR', 'RETURN', 'BREAK'].includes(token.type)) {
            const controlParser = new ControlParser();
            return controlParser.parseControl();
        }

		// ⭐ RETURN — КЛЮЧЕВОЕ СЛОВО ЯЗЫКА
		if (token.type === 'RETURN') {
			return this.parseReturn();
		}

        // === ВЫРАЖЕНИЕ ===
        // Всё остальное — выражение
        const expr = this.expressionParser.parse();
        this.match('SEMICOLON');
        return {
            type: 'ExpressionStatement',
            expression: expr
        };
    }

    // ========== ФЛАГ ==========
    parseFlag() {
        this.expect('FLAG');
        const name = this.expect('IDENTIFIER').value;
        return {
            type: 'FlagDeclaration',
            name: name
        };
    }

    // ========== ПЕРЕМЕННАЯ ==========
    parseVariable() {
		const kind = this.match('VAR')?.value || 
					this.match('CONST')?.value || 
					this.error('Ожидается var или const');
		
		const name = this.expect('IDENTIFIER').value;
		let varType = 'any';
		let arrayElementType = null;  // ← ДЛЯ МАССИВОВ
		let value = null;

		// : type
		if (this.match('COLON')) {
			// ⭐ ПРОВЕРЯЕМ НА array<type>
			if (this.peekValue('array')) {
				this.advance(); // съедаем 'array'
				this.expect('LESS'); // <
				arrayElementType = this.expect('IDENTIFIER').value; // тип элементов
				this.expect('GREATER'); // >
				varType = 'array';
			} else {
				varType = this.expect('IDENTIFIER').value;
			}
		}

		// = value
		if (this.match('ASSIGN')) {
			value = this.expressionParser.parse();
		}

		// ; (опционально)
		this.match('SEMICOLON');

		return {
			type: 'VariableDeclaration',
			kind: kind,
			name: name,
			varType: varType,
			arrayElementType: arrayElementType,  // ← НОВОЕ ПОЛЕ
			value: value
		};
	}

    // ========== БЛОК (только для внутреннего использования) ==========
    parseBlock() {
        this.expect('LBRACE');
        const statements = [];

        while (!this.peekType('RBRACE')) {
            this.skipComments();
            if (this.peekType('RBRACE')) break;
            
            const stmt = this.parseStatement();
            if (stmt) statements.push(stmt);
        }

        this.expect('RBRACE');
        return {
            type: 'BlockStatement',
            body: statements
        };
    }

	// ========== RETURN ==========
	parseReturn() {
		this.expect('RETURN');
		let value = null;
		
		// Проверяем, есть ли выражение после return
		if (!this.peekType('RBRACE') && 
			!this.peekType('SEMICOLON') && 
			!this.peekType('EOF')) {
			value = this.expressionParser.parse();
		}
		
		this.match('SEMICOLON');
		return {
			type: 'ReturnStatement',
			value: value
		};
	}

    // ========== ПАРСИНГ ПРОГРАММЫ ==========
    parseProgram() {
        const body = [];
        
        while (!this.isEnd()) {
            this.skipComments();
            if (this.isEnd()) break;
            
            const stmt = this.parseStatement();
            if (stmt) body.push(stmt);
        }
        
        return {
            type: 'Program',
            body: body
        };
    }
}
