// Парсинг функций (обычных и стрелочных)
class FunctionParser extends BaseParser {
    constructor(tokens, statementParser = null) {
        super(tokens);
        this.expressionParser = new ExpressionParser(tokens);
        this.statementParser = statementParser || new StatementParser(tokens);
        this.statementParser.pos = this.pos;
    }

    // ========== ОБЫЧНАЯ ФУНКЦИЯ ==========
    parseFunction() {
		this.expect('FN');
		const name = this.expect('IDENTIFIER').value;

		this.expect('LPAREN');
		const { params, restParam, useObjectParams } = this.parseParams();
		this.expect('RPAREN');

		let returnType = 'any';
		// ⭐ Проверяем '->' (RETURN_ARROW)
		if (this.match('RETURN_ARROW')) {
			if (this.peekType('IDENTIFIER')) {
				returnType = this.expect('IDENTIFIER').value;
			} else {
				this.error('После "->" должен быть указан тип');
			}
		}

		// ⭐ Ожидаем '{'
		const body = this.parseBlock();

		return {
			type: 'FunctionDeclaration',
			name: name,
			params: params,
			restParam: restParam,
			useObjectParams: useObjectParams,
			returnType: returnType,
			body: body,
			isArrow: false
		};
	}

    // ========== ПАРСИНГ ПАРАМЕТРОВ ==========
    parseParams() {
        const params = [];
        let restParam = null;
        let useObjectParams = false;

        if (this.peekType('LBRACE')) {
            useObjectParams = true;
            this.advance();
        }

        if (!this.peekType('RPAREN') && !this.peekType('RBRACE')) {
            while (true) {
                if (this.match('REST')) {
                    const name = this.expect('IDENTIFIER').value;
                    let type = 'any';
                    if (this.match('COLON')) {
						type = this.expect('IDENTIFIER').value;
                    }
                    restParam = { name, type: type || 'array' };
                    if (this.match('COMMA')) continue;
                    break;
                }
				
                const name = this.expect('IDENTIFIER').value;
                let type = 'any';
                let defaultValue = null;
				
                if (this.match('COLON')) {
					type = this.expect('IDENTIFIER').value;
                }

                if (this.match('ASSIGN')) {
                    defaultValue = this.expressionParser.parse();
                }

				console.error('Тип: ' + type);
                params.push({ name, type, default: defaultValue });

                if (!this.match('COMMA')) break;
            }
        }

        if (useObjectParams) {
            this.expect('RBRACE');
        }

        return { params, restParam, useObjectParams };
    }

    // ========== ПАРСИНГ БЛОКА (через StatementParser) ==========
    parseBlock() {
        // ⭐ ИСПОЛЬЗУЕМ StatementParser ДЛЯ ПАРСИНГА БЛОКА
        this.statementParser.pos = this.pos;
        const block = this.statementParser.parseBlock();
        this.pos = this.statementParser.pos;
        return block;
    }

    // ========== ПРОВЕРКА СТРЕЛОЧНОЙ ФУНКЦИИ ==========
    isArrowFunction() {
        const startPos = this.pos;
        try {
            this.expect('LPAREN');
            this.parseParams();
            this.expect('RPAREN');
            const result = this.peekType('ARROW');
            this.pos = startPos;
            return result;
        } catch (e) {
            this.pos = startPos;
            return false;
        }
    }
}

const codeText = `
    var add = fn(a, b) => {
        return a + b
    }
`;

const lexer = new KernelScriptLexer(codeText);
const tokens = lexer.tokenize();
const parser = new StatementParser(tokens);
const ast = parser.parse();

console.log(JSON.stringify(ast, null, 2));
