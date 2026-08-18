// Lexer by max0818 x DeepSeek
class TokensCollector {
	static Symbols = [
		' ', '\n', ';', '\t', ':', '.', ',',
		'(', ')', '[', ']', '{', '}',
		'+', '-', '*', '/', '%',
		'=', '!',
		'<', '>',
		'&', '|'
	];
	static DoubleOperators = [
		'**',
		'==', '!=',
		'<=', '>=',
		'+=', '-=', '*=', '/=',
		'++', '--',
		'&&', '||',
		'->', '...'
	];
	static QuotesSymbols = ['"', '\'', '`'];

	constructor(code) {
		this.code = code.trim();
		this.init();
	}

	init() {
		this.tokens = [];
		this.strings = [];

		this.getStrings();
		this.remMultCom();
		this.remSingCom();
		this.getSymbolsFromCode();
		this.getTokens();
	}

	getStrings() {
		if (this.code.length === 0) return;
		const tempQuotesArray = [];
		const tempOddQuotesArray = [];

		let copyCode = this.code;
		let newCode = '';

		let lastQuote = null;
		for (let i = 0; i < copyCode.length; i++) {
			if (TokensCollector.QuotesSymbols.includes(copyCode[i])) {
				if (lastQuote === null) {
					lastQuote = copyCode[i];
					tempQuotesArray.push(copyCode[i]);
				} else if (copyCode[i] === lastQuote && copyCode[i - 1] !== '\\') {
					lastQuote = null;
					tempQuotesArray.push(copyCode[i]);
				}
			}
		}

		if (tempQuotesArray.length > 0) {
			for (let i = 0; i < tempQuotesArray.length; i += 2) {
				tempOddQuotesArray.push(tempQuotesArray[i]);
			}
		}

		if (tempOddQuotesArray.length > 0) {
			for (let i = 0; i < tempOddQuotesArray.length; i++) {
				const idx = copyCode.indexOf(tempOddQuotesArray[i]);
				newCode += copyCode.slice(0, idx);
				newCode += '"';

				copyCode = copyCode.slice(idx + 1);

				const idx2 = TokensCollector.checkString(copyCode, tempOddQuotesArray[i]);
				if (idx2 === null) return;

				const temp = tempOddQuotesArray[i] + copyCode.slice(0, idx2 + 1);
				copyCode = copyCode.slice(idx2 + 1);
				this.strings.push(temp);
			}
			newCode += copyCode;
		} else {
			newCode = this.code;
		}

		this.code = newCode;
	}

	remMultCom() {
		if (this.code.length === 0) return;
		let copyCode = this.code;
		let tempCode = '';
		let tempCount = 0;

		for (let i = 0; i < copyCode.length; i++) {
			if (copyCode[i] === '/' && copyCode[i + 1] === '*') tempCount++;
		}

		if (tempCount > 0) {
			for (let i = 0; i < tempCount; i++) {
				const idx = copyCode.indexOf('/*');
				tempCode += copyCode.slice(0, idx);
				const idx2 = copyCode.indexOf('*/');
				copyCode = copyCode.slice(idx2 + 2);
			}
			tempCode += copyCode;
			this.code = tempCode.trim();
		}
	}

	remSingCom() {
		if (this.code.length === 0) return;
		const lines = this.code.split('\n');
		const result = [];
		
		for (const line of lines) {
			const commentIndex = line.indexOf('#');
			if (commentIndex === -1) {
				result.push(line);
			} else {
				const beforeComment = line.slice(0, commentIndex);
				const trimmed = beforeComment.replace(/\s+$/, '');
				if (trimmed.length > 0 || trimmed === '') {
					result.push(trimmed);
				} else {
					result.push('');
				}
			}
		}
		
		this.code = result.join('\n').trim();
	}

	getSymbolsFromCode() {
		this.tempSymbolsArray = [];
		if (this.code.length === 0) return;
		
		let i = 0;
		while (i < this.code.length) {
			let found = false;
			for (const op of TokensCollector.DoubleOperators) {
				if (this.code.startsWith(op, i)) {
					this.tempSymbolsArray.push(op);
					i += op.length;
					found = true;
					break;
				}
			}
			if (found) continue;
			
			if (TokensCollector.Symbols.includes(this.code[i])) {
				this.tempSymbolsArray.push(this.code[i]);
			}
			i++;
		}
	}

	getTokens() {
		if (this.code.length === 0) return;

		if (this.tempSymbolsArray.length > 0) {
			for (let i = 0; i < this.tempSymbolsArray.length; i++) {
				const symbol = this.tempSymbolsArray[i];
				const idx = this.code.indexOf(symbol);
				const temp = this.code.slice(0, idx);

				if (temp.length > 0) {
					const trimmed = temp.trim();
					const num = parseFloat(trimmed);
					const isNumber = !isNaN(num) && trimmed !== '' && /^-?\d+\.?\d*$/.test(trimmed);
					if (isNumber) {
						this.tokens.push(num);
					} else {
						this.tokens.push(temp);
					}
				}
				
				if (symbol !== ' ') {
					this.tokens.push(symbol);
				}
				
				this.code = this.code.slice(idx + symbol.length);
			}
		}

		const idx = this.code.length;
		const temp = this.code.slice(0, idx);
		if (temp.length > 0) {
			const trimmed = temp.trim();
			const num = parseFloat(trimmed);
			const isNumber = !isNaN(num) && trimmed !== '' && /^-?\d+\.?\d*$/.test(trimmed);
			if (isNumber) {
				this.tokens.push(num);
			} else {
				this.tokens.push(temp);
			}
		}
		this.code = this.code.slice(idx + 1);

		TokensCollector.repSep(this.tokens);
		this.setStrings();
		this.remSep();
	}

	getTokensArray() {
		return this.tokens;
	}

	setStrings() {
		if (this.tokens.length === 0) return;
		let temp = 0;
		for (let i = 0; i < this.tokens.length; i++) {
			if (this.tokens[i] === '"') {
				this.tokens[i] = this.strings[temp] || '""';
				temp++;
			}
		}
	}

	remSep() {
		if (this.tokens.length === 0) return;
		const temp = [];
		for (let i = 0; i < this.tokens.length; i++) {
			if (this.tokens[i] !== '\n' || (this.tokens[i] === '\n' && this.tokens[i - 1] !== '\n')) {
				temp.push(this.tokens[i]);
			}
		}
		if (temp[temp.length - 1] === '\n') temp.pop();
		this.tokens = temp;
	}

	static checkString(code, quoteType) {
		if (code.length === 0) return null;
		for (let i = 0; i < code.length; i++) {
			if (code[i] === quoteType && code[i - 1] !== '\\') return i;
		}
		return null;
	}

	static checkSingCom(code) {
		return code.indexOf('\n') > -1 ? code.indexOf('\n') : code.length - 1;
	}

	static repSep(array) {
		if (array.length === 0) return;
		for (let i = 0; i < array.length; i++) {
			if (array[i] === ';') array[i] = '\n';
		}
	}
}

// Parser by DeepSeek
class TokensAssembler {
	constructor(code) {
		this.tokens = new TokensCollector(code).getTokensArray();
		this.pos = 0;
		this.ast = { type: 'Program', body: [] };
	}

	// ========== ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ==========

	peek() {
		return this.tokens[this.pos];
	}

	next() {
		return this.tokens[this.pos++];
	}

	isAtEnd() {
		return this.pos >= this.tokens.length;
	}

	match(value) {
		if (this.peek() === value) {
			return this.next();
		}
		return null;
	}

	expect(value) {
		const token = this.next();
		if (token !== value) {
			throw new Error(`Ожидался '${value}', получен '${token}' на позиции ${this.pos - 1}`);
		}
		return token;
	}

	// ========== ГЛАВНЫЙ МЕТОД ==========

	parse() {
		while (!this.isAtEnd()) {
			const stmt = this.parseStatement();
			if (stmt) {
				this.ast.body.push(stmt);
			}
		}
		return this.ast;
	}

	// ========== ПАРСИНГ УТВЕРЖДЕНИЙ ==========

	parseStatement() {
		while (!this.isAtEnd() && (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ')) {
			this.next();
		}

		const token = this.peek();

		if (token === 'flag') return this.parseFlag();
		if (token === 'var' || token === 'const') return this.parseVariable();
		if (token === 'fun') return this.parseFunction();
		if (token === 'class') return this.parseClass();
		if (token === 'if') return this.parseIf();
		if (token === 'switch') return this.parseSwitch();
		if (token === 'while') return this.parseWhile();
		if (token === 'for') return this.parseFor();
		if (token === 'return') return this.parseReturn();
		if (token === 'break') return this.parseBreak();
		if (token === 'print') return this.parsePrint();
		if (token === 'input') return this.parseInput();
		if (token === 'pass') {
			this.next();
			return { type: 'PassStatement' };
		}

		if (token === undefined || token === '') {
			this.next();
			return null;
		}

		return this.parseExpression();
	}

	// ========== ПАРСИНГ ФЛАГОВ ==========

	parseFlag() {
		this.expect('flag');
		const name = this.next();
		return { type: 'FlagDeclaration', name: name };
	}

	// ========== ПАРСИНГ ПЕРЕМЕННЫХ ==========

	parseVariable() {
		const kind = this.next(); // 'var' или 'const'
		const name = this.next();

		let varType = null;
		let value = null;

		if (this.peek() === ':') {
			this.next();
			varType = this.next();
		}

		if (this.peek() === '=') {
			this.next();
			value = this.parseExpression();
		}

		return {
			type: 'VariableDeclaration',
			kind: kind,
			name: name,
			varType: varType,
			value: value
		};
	}

	// ========== ПАРСИНГ ФУНКЦИЙ ==========

	parseFunction() {
		this.expect('fun');
		const name = this.next();

		this.expect('(');
		
		let useObjectParams = false;
		if (this.peek() === '{') {
			useObjectParams = true;
			this.next();
		}
		
		const params = [];
		let restParam = null;

		if (this.peek() !== ')' && this.peek() !== '}') {
			while (true) {
				if (this.peek() === '...') {
					this.next();
					const restName = this.next();
					let restType = null;
					if (this.peek() === ':') {
						this.next();
						restType = this.next();
					}
					restParam = { name: restName, type: restType || 'array' };
					if (this.peek() === ',') this.next();
					break;
				}

				let paramName = this.next();
				let paramType = null;
				let defaultValue = null;

				if (this.peek() === ':') {
					this.next();
					paramType = this.next();
				}

				if (this.peek() === '=') {
					this.next();
					defaultValue = this.parseExpression();
				}

				params.push({
					name: paramName,
					type: paramType,
					default: defaultValue
				});

				if (this.peek() === ',') {
					this.next();
				} else {
					break;
				}
			}
		}

		if (useObjectParams) {
			this.expect('}');
		}
		
		this.expect(')');

		let returnType = null;
		if (this.peek() === '->') {
			this.next();
			returnType = this.next();
			const validTypes = ['any', 'bool', 'int', 'float', 'string', 'array', 'object', 'function', 'null', 'NaN', 'Infinity'];
			if (!validTypes.includes(returnType)) {
				throw new Error(`Неизвестный тип возврата: ${returnType}`);
			}
		}

		const body = this.parseBlock();

		return {
			type: 'FunctionDeclaration',
			name: name,
			params: params,
			restParam: restParam,
			useObjectParams: useObjectParams,
			returnType: returnType,
			body: body
		};
	}

	// ========== ПАРСИНГ КЛАССОВ ==========

	parseClass() {
		this.expect('class');
		const name = this.next();

		let superClass = null;
		if (this.peek() === 'extends') {
			this.next();
			superClass = this.next();
		}

		const body = this.parseBlock();

		const methods = [];
		const properties = [];
		const staticProperties = [];

		for (const stmt of body.body) {
			if (stmt.type === 'MethodDeclaration') {
				methods.push(stmt);
			} else if (stmt.type === 'VariableDeclaration' && stmt.kind === 'static') {
				staticProperties.push({
					type: 'VariableDeclaration',
					kind: 'static',
					name: stmt.name,
					varType: stmt.varType,
					value: stmt.value
				});
			} else if (stmt.type === 'VariableDeclaration') {
				properties.push({
					type: 'VariableDeclaration',
					kind: 'var',
					name: stmt.name,
					varType: stmt.varType,
					value: stmt.value
				});
			}
		}

		return {
			type: 'ClassDeclaration',
			name: name,
			superClass: superClass,
			properties: properties,
			staticProperties: staticProperties,
			methods: methods
		};
	}

	parseMethod(name, isStatic = false) {
		this.expect('(');
		
		let useObjectParams = false;
		if (this.peek() === '{') {
			useObjectParams = true;
			this.next();
		}
		
		const params = [];
		let restParam = null;

		if (this.peek() !== ')' && this.peek() !== '}') {
			while (true) {
				if (this.peek() === '...') {
					this.next();
					const restName = this.next();
					let restType = null;
					if (this.peek() === ':') {
						this.next();
						restType = this.next();
					}
					restParam = { name: restName, type: restType || 'array' };
					if (this.peek() === ',') this.next();
					break;
				}

				let paramName = this.next();
				let paramType = null;
				let defaultValue = null;

				if (this.peek() === ':') {
					this.next();
					paramType = this.next();
				}

				if (this.peek() === '=') {
					this.next();
					defaultValue = this.parseExpression();
				}

				params.push({
					name: paramName,
					type: paramType,
					default: defaultValue
				});

				if (this.peek() === ',') {
					this.next();
				} else {
					break;
				}
			}
		}

		if (useObjectParams) {
			this.expect('}');
		}
		
		this.expect(')');

		let returnType = null;
		if (this.peek() === '->') {
			this.next();
			returnType = this.next();
			const validTypes = ['any', 'bool', 'int', 'float', 'string', 'array', 'object', 'function', 'null', 'NaN', 'Infinity'];
			if (!validTypes.includes(returnType)) {
				throw new Error(`Неизвестный тип возврата: ${returnType}`);
			}
		}

		const body = this.parseBlock();

		return {
			type: 'MethodDeclaration',
			name: name,
			isStatic: isStatic,
			params: params,
			restParam: restParam,
			useObjectParams: useObjectParams,
			returnType: returnType,
			body: body
		};
	}

	// ========== ПАРСИНГ УПРАВЛЯЮЩИХ КОНСТРУКЦИЙ ==========

	parseIf() {
		this.expect('if');
		this.expect('(');
		const condition = this.parseExpression();
		this.expect(')');
		
		const thenBranch = this.parseBlock();
		const elifBranches = [];
		let elseBranch = null;

		while (this.peek() === 'elif') {
			this.next();
			this.expect('(');
			const elifCondition = this.parseExpression();
			this.expect(')');
			const elifBody = this.parseBlock();
			elifBranches.push({ condition: elifCondition, body: elifBody });
		}

		if (this.peek() === 'else') {
			this.next();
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

	parseSwitch() {
		this.expect('switch');
		this.expect('(');
		const value = this.parseExpression();
		this.expect(')');
		
		this.expect('{');
		const cases = [];
		let defaultCase = null;

		while (!this.isAtEnd() && this.peek() !== '}') {
			if (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ') {
				this.next();
				continue;
			}
			
			if (this.peek() === 'case') {
				this.next();
				this.expect('(');
				const caseValue = this.parseExpression();
				this.expect(')');
				const caseBody = this.parseBlock();
				cases.push({ value: caseValue, body: caseBody });
			} else if (this.peek() === 'default') {
				this.next();
				defaultCase = this.parseBlock();
				break;
			} else {
				break;
			}
		}
		
		this.expect('}');

		return {
			type: 'SwitchStatement',
			value: value,
			cases: cases,
			defaultCase: defaultCase
		};
	}

	parseWhile() {
		this.expect('while');
		this.expect('(');
		const condition = this.parseExpression();
		this.expect(')');
		
		const body = this.parseBlock();

		return {
			type: 'WhileStatement',
			condition: condition,
			body: body
		};
	}

	parseFor() {
		this.expect('for');
		this.expect('(');
		
		const variable = this.next();
		
		if (this.peek() !== 'in') {
			throw new Error(`Ожидался 'in', получен '${this.peek()}'`);
		}
		this.next();
		
		const collection = this.parseExpression();
		this.expect(')');
		
		const body = this.parseBlock();
		
		return {
			type: 'ForStatement',
			variable: variable,
			collection: collection,
			body: body
		};
	}

	// ========== ПАРСИНГ БЛОКОВ ==========

	parseBlock() {
		this.expect('{');
		const statements = [];
		
		while (!this.isAtEnd() && this.peek() !== '}') {
			if (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ') {
				this.next();
				continue;
			}
			statements.push(this.parseStatement());
		}
		
		this.expect('}');
		return { type: 'BlockStatement', body: statements };
	}

	// ========== ПАРСИНГ RETURN, BREAK, PRINT, INPUT ==========

	parseReturn() {
		this.expect('return');
		if (this.peek() === ';' || this.peek() === '}') {
			return { type: 'ReturnStatement', value: null };
		}
		const value = this.parseExpression();
		return { type: 'ReturnStatement', value: value };
	}

	parseBreak() {
		this.expect('break');
		return { type: 'BreakStatement' };
	}

	parsePrint() {
		this.expect('print');
		this.expect('(');
		const value = this.parseExpression();
		this.expect(')');
		return { type: 'PrintStatement', value: value };
	}

	parseInput() {
		this.expect('input');
		this.expect('(');
		const value = this.parseExpression();
		this.expect(')');
		return { type: 'InputStatement', value: value };
	}

	// ========== ВЫРАЖЕНИЯ ==========

	parseExpression() {
		return this.parseAssignment();
	}

	parseAssignment() {
		let left = this.parseLogical();

		if (['=', '+=', '-=', '*=', '/='].includes(this.peek())) {
			const operator = this.next();
			const right = this.parseAssignment();
			return {
				type: 'AssignmentExpression',
				operator: operator,
				left: left,
				right: right
			};
		}

		return left;
	}

	parseLogical() {
		let left = this.parseComparison();

		while (['or', 'and'].includes(this.peek())) {
			const operator = this.next();
			const right = this.parseComparison();
			left = {
				type: 'LogicalExpression',
				operator: operator,
				left: left,
				right: right
			};
		}

		return left;
	}

	parseComparison() {
		let left = this.parseAdditive();

		while (['==', '!=', '<', '>', '<=', '>='].includes(this.peek())) {
			const operator = this.next();
			const right = this.parseAdditive();
			left = {
				type: 'BinaryExpression',
				operator: operator,
				left: left,
				right: right
			};
		}

		return left;
	}

	parseAdditive() {
		let left = this.parseMultiplicative();

		while (['+', '-'].includes(this.peek())) {
			const operator = this.next();
			const right = this.parseMultiplicative();
			left = {
				type: 'BinaryExpression',
				operator: operator,
				left: left,
				right: right
			};
		}

		return left;
	}

	parseMultiplicative() {
		let left = this.parseUnary();

		while (['*', '/', '%'].includes(this.peek())) {
			const operator = this.next();
			const right = this.parseUnary();
			left = {
				type: 'BinaryExpression',
				operator: operator,
				left: left,
				right: right
			};
		}

		return left;
	}

	parseUnary() {
		if (['not', '++', '--'].includes(this.peek())) {
			const operator = this.next();
			const operand = this.parseUnary();
			return {
				type: 'UnaryExpression',
				operator: operator,
				operand: operand
			};
		}

		return this.parseExponentiation();
	}

	parseExponentiation() {
		let left = this.parsePrimary();

		if (this.peek() === '**') {
			const operator = this.next();
			const right = this.parseExponentiation();
			return {
				type: 'BinaryExpression',
				operator: operator,
				left: left,
				right: right
			};
		}

		return left;
	}

	parsePrimary() {
		const token = this.peek();

		if (typeof token === 'number') {
			this.next();
			return { type: 'NumberLiteral', value: token };
		}

		if (typeof token === 'string' && (token.startsWith('"') || token.startsWith("'") || token.startsWith('`'))) {
			this.next();
			return { type: 'StringLiteral', value: token.slice(1, -1) };
		}

		if (token === '[') {
			return this.parseArrayLiteral();
		}

		if (token === '{') {
			const obj = this.parseObjectLiteral();

			// ⭐ ПРОВЕРЯЕМ, ЕСТЬ ЛИ ДОСТУП К СВОЙСТВУ ПОСЛЕ ОБЪЕКТА
			if (this.peek() === '.') {
				return this.parseMemberExpression(obj);
			}

			return obj;
		}

		if (typeof token === 'string' && /[a-zA-Z_]/.test(token[0])) {
			this.next();
			const name = token;

			if (name === 'new') {
				const className = this.next();
				this.expect('(');
				const args = [];
				if (this.peek() !== ')') {
					while (true) {
						args.push(this.parseExpression());
						if (this.peek() === ',') {
							this.next();
						} else {
							break;
						}
					}
				}
				this.expect(')');
				return {
					type: 'NewExpression',
					className: className,
					arguments: args
				};
			}

			if (this.peek() === '(') {
				return this.parseCall(name);
			}

			// ⭐ ИСПРАВЛЕНО: Проверяем точку и обрабатываем MemberExpression
			if (this.peek() === '.') {
				return this.parseMemberExpression(name);
			}

			if (name === 'this') {
				return { type: 'ThisExpression' };
			}

			return { type: 'Identifier', name: name };
		}

		if (token === '(') {
			this.next();
			const expr = this.parseExpression();
			this.expect(')');
			return expr;
		}

		throw new Error(`Неожиданный токен: ${token}`);
	}

	// ========== ВЫЗОВЫ ФУНКЦИЙ ==========

	parseCall(name) {
		this.expect('(');
		const args = [];
		if (this.peek() !== ')') {
			while (true) {
				args.push(this.parseExpression());
				if (this.peek() === ',') {
					this.next();
				} else {
					break;
				}
			}
		}
		this.expect(')');

		return {
			type: 'CallExpression',
			name: name,
			arguments: args
		};
	}

	// ========== MEMBER EXPRESSION ==========

	parseMemberExpression(object) {
		this.expect('.');
		const property = this.next();
		
		// Создаём объект для MemberExpression
		const obj = typeof object === 'string' 
			? { type: 'Identifier', name: object }
			: object;
		
		// Проверяем, не вызов ли это метода (Math.sqrt(16))
		if (this.peek() === '(') {
			const args = [];
			this.expect('(');
			if (this.peek() !== ')') {
				while (true) {
					args.push(this.parseExpression());
					if (this.peek() === ',') {
						this.next();
					} else {
						break;
					}
				}
			}
			this.expect(')');
			
			return {
				type: 'MemberCallExpression',
				object: obj,
				property: property,
				arguments: args
			};
		}
		
		// ⭐ ПРОВЕРЯЕМ ВЛОЖЕННЫЙ ДОСТУП (x.pop.key)
		if (this.peek() === '.') {
			const memberExpr = {
				type: 'MemberExpression',
				object: obj,
				property: property
			};
			return this.parseMemberExpression(memberExpr);
		}
		
		return {
			type: 'MemberExpression',
			object: obj,
			property: property
		};
	}

	// ========== МАССИВЫ И ОБЪЕКТЫ ==========

	parseArrayLiteral() {
		this.expect('[');
		const elements = [];
		
		// ⭐ Пропускаем пробелы, табы и переносы
		while (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ') {
			this.next();
		}
		
		if (this.peek() !== ']') {
			while (true) {
				elements.push(this.parseExpression());
				
				// ⭐ Пропускаем пробелы, табы и переносы
				while (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ') {
					this.next();
				}
				
				if (this.peek() === ',') {
					this.next();
					// ⭐ Пропускаем пробелы, табы и переносы после запятой
					while (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ') {
						this.next();
					}
				} else {
					break;
				}
			}
		}
		
		this.expect(']');
		return { type: 'ArrayLiteral', elements: elements };
	}

	parseObjectLiteral() {
		this.expect('{');
		const properties = [];
		
		// ⭐ Пропускаем пробелы, табы и переносы
		while (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ') {
			this.next();
		}
		
		if (this.peek() !== '}') {
			while (true) {
				const key = this.next();
				
				// ⭐ Пропускаем пробелы, табы и переносы перед ':'
				while (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ') {
					this.next();
				}
				
				this.expect(':');
				
				// ⭐ Пропускаем пробелы, табы и переносы после ':'
				while (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ') {
					this.next();
				}
				
				const value = this.parseExpression();
				properties.push({ key: key, value: value });
				
				// ⭐ Пропускаем пробелы, табы и переносы
				while (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ') {
					this.next();
				}
				
				if (this.peek() === ',') {
					this.next();
					// ⭐ Пропускаем пробелы, табы и переносы после запятой
					while (this.peek() === '\n' || this.peek() === '\t' || this.peek() === ' ') {
						this.next();
					}
				} else {
					break;
				}
			}
		}
		
		this.expect('}');
		return { type: 'ObjectLiteral', properties: properties };
	}
}
