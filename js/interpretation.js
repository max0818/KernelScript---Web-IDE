// Получение токенов
class TokensCollector {
	static Symbols = [
		' ',
		'\n', ';',
		'\t',
		':',
		'.',
		',',
		'(', ')',
		'[', ']',
		'{', '}'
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
		if (this.code.length > 0) {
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
			}

			if (tempOddQuotesArray.length === 0) newCode = this.code;
			
			this.code = newCode;
		}
	}

	remMultCom() {
		if (this.code.length > 0) {
			let copyCode = this.code;
			let tempCount = 0;
			let tempCode = '';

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
	}

	remSingCom() {
		if (this.code.length > 0) {
			let copyCode = this.code;
			let tempCount = 1;
			let tempCode = '';

			for (let i = 0; i < this.code.length; i++) {
				if (copyCode[i] === '\n') tempCount++;
			}

			for (let i = 0; i < tempCount; i++) {
				const idx = TokensCollector.checkSingCom(copyCode);
				const temp = copyCode.slice(0, idx);
				const idx2 = temp.indexOf('#');

				if (idx2 > -1) {
					tempCode += copyCode.slice(0, idx2) + '\n';
					copyCode = copyCode.slice(idx + 1);
				} else {
					tempCode += copyCode.slice(0, idx + 1);
					copyCode = copyCode.slice(idx + 1);
				}
			}

			this.code = tempCode.trim();
		}
	}

	getSymbolsFromCode() {
		this.tempSymbolsArray = [];

		if (this.code.length > 0) {
			for (let i = 0; i < this.code.length; i++) {
				if (TokensCollector.Symbols.includes(this.code[i])) {
					this.tempSymbolsArray.push(this.code[i]);
				}
			}
		}
	}

	getTokens() {
		if (this.code.length > 0) {
			if (this.tempSymbolsArray.length > 0) {
				for (let i = 0; i < this.tempSymbolsArray.length; i++) {
					const idx = this.code.indexOf(this.tempSymbolsArray[i]);
					const temp = this.code.slice(0, idx);

					if (temp.length > 0) this.tokens.push(temp);
					if (this.tempSymbolsArray[i] !== ' ') {
						this.tokens.push(this.tempSymbolsArray[i]);
					}

					this.code = this.code.slice(idx + 1);
				}
			}

			const idx = this.code.length;
			const temp = this.code.slice(0, idx);

			if (temp.length > 0) this.tokens.push(temp);

			this.code = this.code.slice(idx + 1);

			TokensCollector.repSep(this.tokens);
			this.setStrings();
			this.remSep();
		}
	}

	getTokensArray() {
		return this.tokens;
	}

	setStrings() {
		if (this.tokens.length > 0) {
			let temp = 0;

			for (let i = 0; i < this.tokens.length; i++) {
				if (this.tokens[i] === '"') {
					this.tokens[i] = this.strings[temp];
					temp++;
				}
			}
		}
	}

	remSep() {
		if (this.tokens.length > 0) {
			const temp = [];

			for (let i = 0; i < this.tokens.length; i++) {
				if (
					this.tokens[i] !== '\n' ||
					this.tokens[i] === '\n' &&
					this.tokens[i - 1] !== '\n'
				) temp.push(this.tokens[i]);
			}

			if (temp[temp.length - 1] === '\n') temp.pop();

			this.tokens = temp;
		}
	}

	static checkString(code, quoteType) {
		if (code.length > 0) {
			for (let i = 0; i < code.length; i++) {
				if (code[i] === quoteType && code[i - 1] !== '\\') return i;
			}
			return null;
		}
	}

	static checkSingCom(code) {
		return code.indexOf('\n') > -1 ? code.indexOf('\n') : code.length - 1;
	}

	static repSep(array) {
		if (array.length > 0) {
			for (let i = 0; i < array.length; i++) {
				if (array[i] === ';') array[i] = '\n';
			}
		}
	}
}

// Сборка токенов
class TokensAssembler {
	constructor(code) {
		this.tokens = new TokensCollector(code).getTokensArray();

		this.init();
	}

	init() {
		this.parsed = [];
		this.idx = 0;

		this.parse();
	}

	parse() {
		if (this.tokens.length > 0) this.checkToken();
	}

	checkToken() {
		if (this.idx >= this.tokens.length) {
			console.log(this.parsed);
			return;
		}

		const token = this.tokens[this.idx];

		if (
			token === 'var' ||
			token === 'const'
		) this.containerInit(token);
		else if (token === '[') this.arrayInit();
		else if (token === '{') this.objectInit();

		setTimeout(() => this.checkToken());
	}

	containerInit(token) {
		const obj = {keyword: token};
		this.idx++;
		const name = this.tokens[this.idx];

		obj.key = name;

		if (this.tokens[this.idx + 1] === ':') {
			this.idx += 2;
			obj.type = this.tokens[this.idx];
			
			if (this.tokens[this.idx + 1] === '=') {
				this.idx += 2;
				if (this.tokens[this.idx] === '[') obj.value = this.arrayInit();
				else if (this.tokens[this.idx] === '{') obj.value = this.objectInit();
				//else if (this.tokens[this.idx] === '(') this.functionBodyInit();
				else obj.value = this.tokens[this.idx];
			}
		} else if (this.tokens[this.idx + 1] === '=') {
			this.idx += 2;
			obj.value = this.tokens[this.idx];
		}
		
		this.idx += 2;
		this.parsed.push(obj);
	}

	arrayInit() {
		const temp = [];

		let idx = -1;

		for (let i = this.idx + 1; i < this.tokens.length; i++) {
			if (this.tokens[i] === ']') {
				idx = i;
				break;
			} else if (
				this.tokens[i] !== ',' &&
				this.tokens[i] !== '\t' &&
				this.tokens[i] !== '\n'
			) temp.push(this.tokens[i]);
		}

		this.idx = idx + 2;
		return temp;
	}

	objectInit() {
		const temp = {};

		let idx = -1;

		for (let i = this.idx + 1; i < this.tokens.length; i++) {
			if (this.tokens[i] === '}') {
				idx = i;
				break;
			} else if (
				this.tokens[i] !== ',' &&
				this.tokens[i] !== '\t' &&
				this.tokens[i] !== '\n'
			) {
				temp[this.tokens[i]] = this.tokens[i + 2];
				i += 2;
			}
		}

		this.idx = idx + 2;
		return temp;
	}

	functionBodyInit() {}

	functionInit() {}

	whileInit() {}

	classInit() {}
}


/*

[
	'flag', 'import', 'from', // Начало файла
	'fun', 'return', 'async', 'await', 'pass', // Функции
	'try', 'catch', 'finally', // Асинхронность
	'export', // Экспорт
];

*/
