// 6_Control.js — ИСПРАВЛЕННАЯ ВЕРСИЯ

class ControlParser extends BaseParser {
    constructor() {
        super();
        this.expressionParser = new ExpressionParser();
        this.statementParser = new StatementParser();
    }

    parseControl() {
        const token = this.peek();
        
        if (token.type === 'IF') {
            return this.parseIf();
        }
        if (token.type === 'MATCH') {
            return this.parseMatch();
        }
        if (token.type === 'WHILE') {
            return this.parseWhile();
        }
        if (token.type === 'RETURN') {
            return this.parseReturn();
        }
        if (token.type === 'BREAK') {
            return this.parseBreak();
        }
        
        this.error(`Неизвестная управляющая конструкция: ${token.type}`);
    }

    // ========== IF ==========
    parseIf() {
        this.expect('IF');
        this.expect('LPAREN');
        const condition = this.expressionParser.parse();
        this.expect('RPAREN');
        const thenBranch = this.parseBlock();

        const elifBranches = [];
        let elseBranch = null;

        while (this.peekType('ELIF')) {
            this.advance();
            this.expect('LPAREN');
            const elifCondition = this.expressionParser.parse();
            this.expect('RPAREN');
            const elifBody = this.parseBlock();
            elifBranches.push({ condition: elifCondition, body: elifBody });
        }

        if (this.peekType('ELSE')) {
            this.advance();
            elseBranch = this.parseBlock();
        }

        return {
            type: 'IfStatement',
            condition: condition,
            thenBranch: thenBranch,
            elifBranches: elifBranches,
            elseBranch: elseBranch
        };
    }

    // ========== MATCH ==========
    parseMatch() {
        this.expect('MATCH');
        this.expect('LPAREN');
        const value = this.expressionParser.parse();
        this.expect('RPAREN');
        this.expect('LBRACE');

        const cases = [];
        let defaultCase = null;

        while (!this.peekType('RBRACE')) {
            this.skipComments();
            if (this.peekType('RBRACE')) break;

            if (this.peekType('CASE')) {
                this.advance();
                this.expect('LPAREN');
                const caseValue = this.expressionParser.parse();
                this.expect('RPAREN');
                const caseBody = this.parseBlock();
                cases.push({ value: caseValue, body: caseBody });
                continue;
            }

            if (this.peekValue('_')) {
                this.advance();
                defaultCase = this.parseBlock();
                continue;
            }

            this.error(`Ожидался 'case' или '_' в match, получен ${this.peek().type}`);
        }

        this.expect('RBRACE');

        return {
            type: 'MatchStatement',
            value: value,
            cases: cases,
            defaultCase: defaultCase
        };
    }

    // ========== WHILE ==========
    parseWhile() {
        this.expect('WHILE');
        this.expect('LPAREN');
        const condition = this.expressionParser.parse();
        this.expect('RPAREN');
        const body = this.parseBlock();

        return {
            type: 'WhileStatement',
            condition: condition,
            body: body
        };
    }

    // ========== RETURN ==========
    parseReturn() {
		this.expect('RETURN');
		let value = null;
		
		if (!this.peekType('RBRACE') && 
			!this.peekType('SEMICOLON') && 
			!this.peekType('EOF')) {
			value = this.expressionParser.parse();
			// ⭐ ПРОВЕРЯЕМ, ЧТО ПОСЛЕ ВЫРАЖЕНИЯ НИЧЕГО НЕТ
			if (!this.peekType('RBRACE') && !this.peekType('SEMICOLON') && !this.peekType('EOF')) {
				this.error('После return может быть только одно выражение');
			}
		}
		
		this.match('SEMICOLON');
		return {
			type: 'ReturnStatement',
			value: value
		};
	}

    // ========== BREAK ==========
    parseBreak() {
		this.expect('BREAK');
		// ⭐ ПРОВЕРЯЕМ, ЧТО ПОСЛЕ BREAK НИЧЕГО НЕТ
		if (!this.peekType('RBRACE') && !this.peekType('SEMICOLON') && !this.peekType('EOF')) {
			this.error('После break не может быть выражений');
		}
		this.match('SEMICOLON');
		return {
			type: 'BreakStatement'
		};
	}

    // ========== БЛОК ==========
    parseBlock() {
        return this.statementParser.parseBlock();
    }
}
