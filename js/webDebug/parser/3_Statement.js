// Парсинг утверждений верхнего уровня
class StatementParser extends BaseParser {
    constructor(tokens) {
        super(tokens);
        this.debug = true;
    }

    // ========== ОТЛАДКА ==========
    log(message, data = null) {
        if (!this.debug) return;
        const token = this.peek();
        const pos = token ? `${token.line}:${token.column}` : '?:?';
        console.log(`[DEBUG] ${pos} ${message}`, data || '');
    }

    // ========== ТОЧКА ВХОДА ==========
    parse() {
        console.log('=== НАЧАЛО ПАРСИНГА ===');
        const body = [];
        let stmtCount = 0;
		let steps = 0;
        while (!this.isEnd() && steps < 100) {
            this.skipComments();
            if (this.isEnd()) break;
            stmtCount++;
            console.log(`\n--- Утверждение #${stmtCount} ---`);
            const stmt = this.parseStatement();
            if (stmt) {
                console.log(`[УТВЕРЖДЕНИЕ] Тип: ${stmt.type}`);
                body.push(stmt);
            }
			steps++;
        }
        console.log(`\n=== ПАРСИНГ ЗАВЕРШЁН (${body.length} утверждений) ===`);
        return {
            type: 'Program',
            body: body
        };
    }

    // ========== ПАРСИНГ УТВЕРЖДЕНИЯ ==========
    parseStatement() {
        this.skipComments();
        if (this.isEnd()) return null;

        const token = this.peek();
        this.log(`parseStatement: токен = "${token.value}" (тип: ${token.type})`);

        if (token.type === 'FLAG') {
            this.log('→ FLAG');
            return this.parseFlag();
        }

        if (token.type === 'VAR' || token.type === 'CONST') {
            this.log('→ VAR/CONST');
            return this.parseVariable();
        }

        if (token.type === 'FN') {
            this.log('→ FN');
            return this.parseFunction();
        }

        if (token.type === 'CLASS') {
            this.log('→ CLASS');
            return this.parseClass();
        }

        if (token.type === 'IF') {
            this.log('→ IF');
            return this.parseIf();
        }
        if (token.type === 'MATCH') {
            this.log('→ MATCH');
            return this.parseMatch();
        }
        if (token.type === 'WHILE') {
            this.log('→ WHILE');
            return this.parseWhile();
        }
        if (token.type === 'FOR') {
            this.log('→ FOR');
            return this.parseFor();
        }

        if (token.type === 'RETURN') {
            this.log('→ RETURN');
            return this.parseReturn();
        }
        if (token.type === 'BREAK') {
            this.log('→ BREAK');
            return this.parseBreak();
        }

        if (token.type === 'PRINT') {
            this.log('→ PRINT');
            return this.parsePrint();
        }
        if (token.type === 'INPUT') {
            this.log('→ INPUT');
            return this.parseInput();
        }/*

        if (token.type === 'LBRACE') {
            this.log('→ LBRACE (блок)');
            return this.parseBlock();
        }*/

        this.log('→ ВЫРАЖЕНИЕ (ExpressionParser)');
        const exprParser = new ExpressionParser(this.tokens);
        exprParser.pos = this.pos;
        const expr = exprParser.parse();
        this.pos = exprParser.pos;
        return {
            type: 'ExpressionStatement',
            expression: expr
        };
    }

    // ========== ФЛАГ ==========
    parseFlag() {
        this.log('parseFlag: начало');
        this.expect('FLAG');
        const name = this.expect('IDENTIFIER').value;
        this.log(`parseFlag: имя = "${name}"`);
        return {
            type: 'FlagDeclaration',
            name: name
        };
    }

    // ========== ПЕРЕМЕННАЯ ==========
    parseVariable() {
		this.log('parseVariable: начало');
		const kind = this.advance().value;
		this.log(`parseVariable: kind = "${kind}"`);

		const name = this.expect('IDENTIFIER').value;
		this.log(`parseVariable: name = "${name}"`);

		let varType = null;
		if (this.match('COLON')) {
			varType = this.expect('IDENTIFIER').value;
			this.log(`parseVariable: varType = "${varType}"`);
		}

		let value = null;
		if (this.match('ASSIGN')) {
			this.log('parseVariable: есть "=", парсим выражение');

			// ⭐ ПЕРЕДАЁМ УПРАВЛЕНИЕ ExpressionParser
			const exprParser = new ExpressionParser(this.tokens);
			exprParser.pos = this.pos;
			value = exprParser.parse();
			this.pos = exprParser.pos; // Обновляем позицию!
			this.log('parseVariable: значение =', value);
		} else {
			this.log('parseVariable: нет "=", value = null');
		}

		const result = {
			type: 'VariableDeclaration',
			kind: kind,
			name: name,
			varType: varType,
			value: value
		};
		this.log('parseVariable: результат =', result);
		return result;
	}

    // ========== БЛОК ==========
    parseBlock() {
        this.log('parseBlock: начало');
        this.expect('LBRACE');
        const statements = [];

        while (!this.peekType('RBRACE')) {
            this.skipComments();
            if (this.peekType('RBRACE')) break;
            const stmt = this.parseStatement();
            if (stmt) statements.push(stmt);
        }

        this.expect('RBRACE');
        this.log(`parseBlock: ${statements.length} утверждений`);
        return {
            type: 'BlockStatement',
            body: statements
        };
    }

    // ========== ФУНКЦИИ ==========
	parseFunction() {
		const functionParser = new FunctionParser(this.tokens);
		functionParser.pos = this.pos;
		const result = functionParser.parseFunction();
		this.pos = functionParser.pos;
		return result;
	}

	// ========== RETURN ==========
	parseReturn() {
		this.expect('RETURN');
		
		// ⭐ Проверяем, есть ли выражение после return
		if (this.peekType('RBRACE') || 
			this.peekType('SEMICOLON') || 
			this.peekType('NEWLINE') ||
			this.peekType('EOF')) {  // ← ДОБАВЛЯЕМ EOF!
			return {
				type: 'ReturnStatement',
				value: null
			};
		}
		
		// Парсим выражение
		const exprParser = new ExpressionParser(this.tokens);
		exprParser.pos = this.pos;
		const value = exprParser.parse();
		this.pos = exprParser.pos;
		
		return {
			type: 'ReturnStatement',
			value: value
		};
	}

    // ========== ЗАГЛУШКИ ==========

    parseClass() {
        this.error('Классы будут реализованы в 5_Class.js');
    }

    parseIf() {
        this.error('Условные операторы будут реализованы в 6_Control.js');
    }

    parseMatch() {
        this.error('Match будет реализован в 6_Control.js');
    }

    parseWhile() {
        this.error('Циклы будут реализованы в 6_Control.js');
    }

    parseFor() {
        this.error('Циклы for будут реализованы в 6_Control.js');
    }

    parseBreak() {
        this.error('Break будет реализован в 6_Control.js');
    }

    parsePrint() {
        this.error('Print будет реализован в 6_Control.js');
    }

    parseInput() {
        this.error('Input будет реализован в 6_Control.js');
    }
}
