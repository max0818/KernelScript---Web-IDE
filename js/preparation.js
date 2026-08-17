// ЛЕКСЕР by max0818 x DeepSeek
class TokensCollector {
	static Symbols = [
		' ', '\n', ';', '\t', ':', '.', ',',
		'(', ')', '[', ']', '{', '}',
		'+', '-', '*', '/', '%',
		// ⭐ Степень (но ** нужно обрабатывать отдельно!)
		// '**' нельзя просто добавить, это два символа
		// ⭐ Присвоение
		'=', '!',
		// ⭐ Сравнение
		'<', '>',
		// ⭐ Битовые
		'&', '|'
	];
	static DoubleOperators = ['**', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '++', '--', '&&', '||', '->', '...'];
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
		
		// Удаляем все # до конца строки, учитывая что # может быть в строке? 
		// Но строки уже заменены на '"', так что # вне строк — это комментарий.
		const lines = this.code.split('\n');
		const result = [];
		
		for (const line of lines) {
			const commentIndex = line.indexOf('#');
			if (commentIndex === -1) {
				result.push(line);
			} else {
				// Обрезаем строку до комментария, но оставляем пробелы перед ним
				const beforeComment = line.slice(0, commentIndex);
				// Удаляем все пробелы в конце перед комментарием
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
			// Проверяем двойные операторы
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
			
			// Проверяем одинарные операторы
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

// ПАРСЕР by DeepSeek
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
		if (token === 'for') return this.parseFor();  // ⭐ ДОБАВЛЯЕМ!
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

		let type = null;
		let value = null;

		if (this.peek() === ':') {
			this.next();
			type = this.next();
		}

		if (this.peek() === '=') {
			this.next();
			value = this.parseExpression();
		}

		return {
			type: 'VariableDeclaration',
			kind: kind,
			name: name,
			type: type,
			value: value
		};
	}

	// ========== ПАРСИНГ ФУНКЦИЙ ==========

	parseFunction() {
		this.expect('fun');
		const name = this.next();

		// ⭐ ПАРСИМ ПАРАМЕТРЫ
		this.expect('(');
		
		// ⭐ Поддержка объекта для параметров (порядок не важен)
		let useObjectParams = false;
		if (this.peek() === '{') {
			useObjectParams = true;
			this.next(); // пропускаем '{'
		}
		
		const params = [];
		let restParam = null;

		if (this.peek() !== ')' && this.peek() !== '}') {
			while (true) {
				// ⭐ REST-ПАРАМЕТР
				if (this.peek() === '...') {
					this.next();
					const restName = this.next();
					let restType = null;
					if (this.peek() === ':') {
						this.next();
						restType = this.next();
					}
					restParam = { name: restName, type: restType || 'array' };
					// rest-параметр всегда последний
					if (this.peek() === ',') this.next();
					break;
				}

				let paramName = this.next();
				let paramType = null;
				let defaultValue = null;

				// Тип параметра
				if (this.peek() === ':') {
					this.next();
					paramType = this.next();
				}

				// Дефолтное значение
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

		// Закрываем объект, если он был открыт
		if (useObjectParams) {
			this.expect('}');
		}
		
		this.expect(')');

		// ⭐ ТИП ВОЗВРАТА
		let returnType = null;
		if (this.peek() === '->') {
			this.next();
			returnType = this.next();
			// Проверяем валидность типа
			const validTypes = ['any', 'bool', 'int', 'float', 'string', 'array', 'object', 'function', 'null', 'NaN', 'Infinity'];
			if (!validTypes.includes(returnType)) {
				throw new Error(`Неизвестный тип возврата: ${returnType}`);
			}
		}

		// ⭐ ТЕЛО ФУНКЦИИ
		this.expect(':');
		if (this.peek() === '\n') this.next();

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

		this.expect(':');
		
		// Пропускаем перенос строки после :
		if (this.peek() === '\n') this.next();

		const methods = [];
		const properties = [];
		const staticProperties = [];

		while (!this.isAtEnd() && this.peek() !== '\n' && this.peek() !== '' && this.peek() !== ' ') {
			// Пропускаем пробелы и табуляцию
			if (this.peek() === '\t' || this.peek() === ' ') {
				this.next();
				continue;
			}
			
			if (this.peek() === 'static') {
				this.next();
				const propName = this.next();
				this.expect(':');
				const propType = this.next();
				this.expect('=');
				const propValue = this.parseExpression();
				staticProperties.push({ name: propName, type: propType, value: propValue });
				continue;
			}

			if (this.peek() !== 'init' && this.peek() !== 'static' && !this.isAtEnd()) {
				const propName = this.next();
				if (this.peek() === ':') {
					this.next();
					const propType = this.next();
					if (this.peek() === '=') {
						this.next();
						const propValue = this.parseExpression();
						properties.push({ name: propName, type: propType, value: propValue });
					} else {
						properties.push({ name: propName, type: propType, value: null });
					}
					continue;
				}
			}

			if (this.peek() === 'init') {
				methods.push(this.parseMethod('init'));
			} else if (this.peek() === 'static') {
				this.next();
				const methodName = this.next();
				methods.push(this.parseMethod(methodName, true));
			} else {
				const methodName = this.next();
				methods.push(this.parseMethod(methodName));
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
		
		// ⭐ Поддержка объекта для параметров
		let useObjectParams = false;
		if (this.peek() === '{') {
			useObjectParams = true;
			this.next();
		}
		
		const params = [];
		let restParam = null;

		if (this.peek() !== ')' && this.peek() !== '}') {
			while (true) {
				// ⭐ REST-ПАРАМЕТР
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

		// ⭐ ТИП ВОЗВРАТА
		let returnType = null;
		if (this.peek() === '->') {
			this.next();
			returnType = this.next();
			const validTypes = ['any', 'bool', 'int', 'float', 'string', 'array', 'object', 'function', 'null', 'NaN', 'Infinity'];
			if (!validTypes.includes(returnType)) {
				throw new Error(`Неизвестный тип возврата: ${returnType}`);
			}
		}

		this.expect(':');
		if (this.peek() === '\n') this.next();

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
		this.expect(':');
		
		// Пропускаем перенос строки после :
		if (this.peek() === '\n') this.next();

		const thenBranch = this.parseBlock();
		const elifBranches = [];
		let elseBranch = null;

		while (this.peek() === 'elif') {
			this.next();
			this.expect('(');
			const elifCondition = this.parseExpression();
			this.expect(')');
			this.expect(':');
			if (this.peek() === '\n') this.next();
			const elifBody = this.parseBlock();
			elifBranches.push({ condition: elifCondition, body: elifBody });
		}

		if (this.peek() === 'else') {
			this.next();
			this.expect(':');
			if (this.peek() === '\n') this.next();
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
		this.expect(':');
		
		// Пропускаем перенос строки после :
		if (this.peek() === '\n') this.next();

		const cases = [];
		let defaultCase = null;

		while (!this.isAtEnd() && this.peek() !== '}') {
			// Пропускаем пробелы, табуляцию и переносы
			if (this.peek() === '\t' || this.peek() === ' ' || this.peek() === '\n') {
				this.next();
				continue;
			}
			
			if (this.peek() === 'case') {
				this.next();
				this.expect('(');
				const caseValue = this.parseExpression();
				this.expect(')');
				this.expect(':');
				if (this.peek() === '\n') this.next();
				const caseBody = this.parseBlock();
				cases.push({ value: caseValue, body: caseBody });
			} else if (this.peek() === 'default') {
				this.next();
				this.expect(':');
				if (this.peek() === '\n') this.next();
				defaultCase = this.parseBlock();
				break;
			} else {
				break;
			}
		}
		
		// Если был открыт блок с {}, закрываем его
		if (this.peek() === '}') this.next();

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
		this.expect(':');
		
		// Пропускаем перенос строки после :
		if (this.peek() === '\n') this.next();
		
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
		
		// ⭐ Парсим переменную (например, num)
		const variable = this.next();
		
		// ⭐ Проверяем 'in'
		if (this.peek() !== 'in') {
			throw new Error(`Ожидался 'in', получен '${this.peek()}'`);
		}
		this.next();  // Пропускаем 'in'
		
		// ⭐ Парсим коллекцию (например, numbers)
		const collection = this.parseExpression();
		this.expect(')');
		this.expect(':');
		if (this.peek() === '\n') this.next();
		
		// ⭐ Парсим тело цикла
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
		const statements = [];

		// Если есть '{', читаем до '}'
		if (this.peek() === '{') {
			this.next();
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

		// Python-стиль: читаем до конца строки
		// ⭐ Убираем проверку на \n, потому что parseStatement() теперь сам пропускает пробелы
		while (!this.isAtEnd() && this.peek() !== '\n') {
			if (this.peek() === '\t' || this.peek() === ' ') {
				this.next();
				continue;
			}
			if (this.peek() === '' || this.peek() === undefined) break;
			statements.push(this.parseStatement());
		}
		
		// ⭐ Пропускаем перенос строки после блока
		if (this.peek() === '\n') {
			this.next();
		}
		
		return { type: 'BlockStatement', body: statements };
	}

	// ========== ПАРСИНГ RETURN, BREAK, PRINT, INPUT ==========

	parseReturn() {
		this.expect('return');
		if (this.peek() === '\n' || this.peek() === ';') {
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

	// ========== ВЫРАЖЕНИЯ (с приоритетами) ==========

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

		// Число
		if (typeof token === 'number') {
			this.next();
			return { type: 'NumberLiteral', value: token };
		}

		// Строка
		if (typeof token === 'string' && (token.startsWith('"') || token.startsWith("'") || token.startsWith('`'))) {
			this.next();
			return { type: 'StringLiteral', value: token.slice(1, -1) };
		}

		// Массив
		if (token === '[') {
			return this.parseArrayLiteral();
		}

		// Объект
		if (token === '{') {
			return this.parseObjectLiteral();
		}

		// Идентификатор или вызов функции
		if (typeof token === 'string' && /[a-zA-Z_]/.test(token[0])) {
			this.next();
			const name = token;

			// new ClassName(...)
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

			// Вызов функции
			if (this.peek() === '(') {
				return this.parseCall(name);
			}

			// this
			if (name === 'this') {
				return { type: 'ThisExpression' };
			}

			return { type: 'Identifier', name: name };
		}

		// Выражение в скобках
		if (token === '(') {
			this.next();
			const expr = this.parseExpression();
			this.expect(')');
			return expr;
		}

		throw new Error(`Неожиданный токен: ${token}`);
	}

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

	parseArrayLiteral() {
		this.expect('[');
		const elements = [];
		if (this.peek() !== ']') {
			while (true) {
				elements.push(this.parseExpression());
				if (this.peek() === ',') {
					this.next();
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
		if (this.peek() !== '}') {
			while (true) {
				const key = this.next();
				this.expect(':');
				const value = this.parseExpression();
				properties.push({ key: key, value: value });
				if (this.peek() === ',') {
					this.next();
				} else {
					break;
				}
			}
		}
		this.expect('}');
		return { type: 'ObjectLiteral', properties: properties };
	}
}
