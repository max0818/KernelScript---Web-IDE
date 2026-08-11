class TokensCreator {
	static Symbols = [
		' ',
		'\n', ';',
		'\t',
		':',
		'.',
		',',
		'(', ')',
		'[', ']',
		'{', '}',
	];

	/*[
		'flag', 'import', 'from', // Начало файла
		'var', 'const', // Переменные и константы
		'if', 'elif', 'else', // Условия
		'while', 'do', 'for', 'break', // Циклы
		'switch', 'case', // Проверка
		'fun', 'return', 'async', 'await', 'pass', // Функции
		'try', 'catch', 'finally', // Асинхронность
		'class', 'extends', 'init', 'new', 'this', // Классы
		'export', // Экспорт

		'=', '+=', '-=', '*=', '/=', '++', '--', // Присвоение
		'+', '-', '*', '/', '**', '%', // Арифметика
		'==', '!=', '<', '>', '<=', '>=', // Сравнение
		'&', '|', '<<', '>>', // Операции с битами

		'true', 'false', // Положительное и отрицательное значения
		'not', 'or', 'and', // Логические операторы

		'bool', // Логика
		'int', 'float', // Числа
		'string', // Строки
		'array', 'object', // Сложные
		'function', 'class', // Структуры

		'undefined', 'NaN', 'Infinity', // Доп. значения

		// Спец. символы
		'\t', '\n', ';', ':', '?',
		'(', ')', '[', ']', '{', '}',
		'"', '\'', '`',

		'print'//, 'input', // Вывод и ввод
	];
	static FlagsWords = {
		'Console': [
			'print',
			'input',
			'clear',
		],
		'Math': [
			'sqrt',
			'random',
			'round',
			'floor',
			'min',
			'max',
			'PI',
			'E',
			'toInt',
			'toFloat',
		],
		'String': [
			'slice',
			'includes',
			'repeat',
			'indexOf',
			'lastIndexOf',
			'toUpperCase',
			'toLowerCase',
			'toString',
			'size',
		],
		'Array': [
			'includes',
			'indexOf',
			'lastIndexOf',
			'push',
			'pop',
			'copy',
			'delete',
			'typeOfArray',
			'sort',
			'forEach',
			'map',
		],
		'Object': [
			'getKeys',
			'getValues',
			'getAll',
			'copy',
			'in',
			'delete',
			'freeze',
			'size',
		],
		'JSON': [
			'stringify',
			'parse',
		],
		'Navigator': [
			'Date',
			'System',
			'Keyboard',
			'Mouse',
			'Gamepad',
			'Audio',
			'2D',
			'Network',
			'Bluetooth',
			'NFC',
			'FileSystem',
		],
		'CPU': [
			'info',
			'thread',
			'core',
			'free',
			'call',
			'asm',
		],
		'RAM': [
			'disableAutoFree',
			'info',
			'read',
			'write',
			'free',
		],
		'Typing': [
			'disableAutoTyping',
		],
	};*/

	constructor(code) {
		this.code = code.trim();

		this.init();
	}

	init() {
		this.tokens = [];

		this.tempSymbolsArray = [];
		this.getSymbolsFromCode();

		this.getTokens();
	}

	getSymbolsFromCode() {
		if (this.code.length > 0) {
			for (let i = 0; i < this.code.length; i++) {
				if (TokensCreator.Symbols.includes(this.code[i])) this.tempSymbolsArray.push(this.code[i]);
			}
		}
	}

	getTokens() {
		if (this.code.length > 0) {
			if (this.tempSymbolsArray.length > 0) {
				for (let i = 0; i < this.tempSymbolsArray.length; i++) {
					const idx = this.code.indexOf(this.tempSymbolsArray[i]);
					const temp = this.code.slice(0, idx);

					if (
						temp[0] === '"' ||
						temp[0] === '\'' ||
						temp[0] === '`'
					) {
						this.code = this.code.slice(idx);

						const temp2 = this.code.slice(0, this.code.indexOf(temp[0]) + 1);
						this.tokens.push(temp + temp2);

						this.code = this.code.slice(this.code.indexOf(temp[0]) + 1);
					} else {
						if (temp.length > 0) this.tokens.push(temp);
						if (this.tempSymbolsArray[i] !== ' ') this.tokens.push(this.tempSymbolsArray[i]);

						this.code = this.code.slice(idx + 1);
					}
				}
			}

			const idx = this.code.length;
			const temp = this.code.slice(0, idx);

			if (temp.length > 0) this.tokens.push(temp);

			this.code = this.code.slice(idx + 1);

			TokensCreator.repSep(this.tokens);
			TokensCreator.remDblSep(this.tokens);
		}

		console.log(this.tokens);
	}

	getTokensArray() {
		return this.tokens;
	}

	static repSep(array) {
		if (array.length > 0) {
			for (let i = 0; i < array.length; i++) {
				if (array[i] === ';') array[i] = '\n';
			}
		}
	}

	static remDblSep(array) {
		if (array.length > 0) {
			let lastIndex = array.indexOf('\n');

			for (let i = lastIndex + 1; i < array.length; i++) {
				if (array[i] === '\n' && i === lastIndex + 1) {
					array[i] = ';;';
				} else if (array[i] === '\n') {
					lastIndex = i;
				}
			}

			let lastIndexNearTab = array.indexOf('\n');

			for (let i = lastIndexNearTab + 1; i < array.length; i++) {
				if (array[i] === '\t' && i === lastIndexNearTab + 1) {
					array[i - 1] = ';;';
				} else if (array[i] === '\n') {
					lastIndexNearTab = i;
				}
			}
		}
	}
}
