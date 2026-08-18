const aside = document.querySelector('aside');
const h2 = document.querySelector('h2');
const runBtn = document.getElementById('runBtn');
const downloadBtn = document.getElementById('downloadBtn');
const uploadBtn = document.getElementById('uploadBtn');
const compBtn = document.getElementById('compBtn');
const debugConsoleBody = document.querySelector('.console');

const version = 'v1.0';

let isUploadOpened = false;

// DebugConsole by max0818
class DebugConsole extends Console {
	constructor() {
		const resize = debugConsoleBody.querySelector('.console-resize');
		const close = debugConsoleBody.querySelector('button');
		const value = debugConsoleBody.querySelector('.console-value');

		super(value.querySelector('div'));
		this.value = value;

		this.height = '500px';

		this.cursor();

		resize.onmousedown = ed => {
			document.onmousemove = e => {
				const temp = window.innerHeight - e.clientY + ed.offsetY;
				debugConsoleBody.style.height = temp + 'px';
			};

			document.onmouseup = () => {
				this.height = debugConsoleBody.style.height;
				document.onmousemove = null;
				document.onmouseup = null;
			};
		};

		close.onclick = () => this.close();
	}

	print(...value) {
		super.print(...value);

		this.value.scrollTop = this.value.scrollHeight;
	}

	cursor() {
		setTimeout(() => {
			this.element.classList.toggle('cursor');
			this.cursor();
		}, 250);
	}
	
	open() {
		debugConsoleBody.style.height = this.height;
		debugConsoleBody.classList.add('opened');
	}

	close() {
		debugConsoleBody.style.height = 0;
		debugConsoleBody.classList.remove('opened');
		this.clear();
	}
}

const debugConsole = new DebugConsole();

document.onkeydown = e => {
	if (e.key === 'F1') {
		e.preventDefault();

		runBtn.click();
	} else if (e.key === 'F2') {
		e.preventDefault();

		downloadBtn.click();
	} else if (e.key === 'F3') {
		e.preventDefault();

		uploadBtn.click();
	} else if (e.key === 'F4') {
		e.preventDefault();

		compBtn.click();
	}
};

aside.oncontextmenu = e => e.preventDefault();

h2.onclick = () => alert(`
KernelScript - Web Edition:

kernelScript ${version}
KernelScript Web IDE

Created by max0818 x DeepSeek
2026
`);

runBtn.onclick = () => {
	debugConsole.open();

	/*
	try {
		const codeValue = code.value;
		const parser = new TokensAssembler(codeValue);
		const ast = parser.parse();
		
		// Очищаем консоль браузера
		console.clear();
		console.log('=== КОД ===');
		console.log(codeValue);
		console.log('=== AST ===');
		console.log(JSON.stringify(ast, null, 2));
		console.log('=== ВЫПОЛНЕНИЕ ===');
		
		// Запускаем интерпретатор с дебагом
		const interpreter = new KSInterpreter(ast, true); // true = дебаг включён
		const result = interpreter.execute();
		
		console.log('=== РЕЗУЛЬТАТ ===');
		console.log(result);
	} catch (error) {
		console.log('=== КОД ===');
		console.log(code.value);
		console.error('❌ ОШИБКА:', error.message);
		console.trace();
		
		// Показываем ошибку в консоли IDE
		const consoleEl = document.getElementById('console');
		if (consoleEl) {
			const line = document.createElement('div');
			line.style.color = 'red';
			line.textContent = `❌ ${error.message}`;
			consoleEl.appendChild(line);
		}
	}*/
};

downloadBtn.onclick = () => {
	if (code.value.trim().length === 0) {
		alert('Файл пуст');
		return;
	}

	const blob = new Blob([code.value], {type: 'text/plain;charset=utf-8'});
	const link = document.createElement('a');
	link.href = URL.createObjectURL(blob);
	link.download = 'Code File.ks';
	link.click();
	URL.revokeObjectURL(link.href);
};

uploadBtn.onclick = () => {
	if (isUploadOpened) return;
	isUploadOpened = true;

	const temp = document.createElement('div');
	temp.classList.add('upload-body');
	document.body.appendChild(temp);
	temp.innerHTML = `
		<article>
			<div>
				<div>
					<h2>Нажмите или перетащите файл в эту область</h2>
					<h4>Для выхода нажмите клавишу ESC, F3 или правую кнопку мыши</h4>
				</div>
			</div>
		</article>
	`;

	temp.oncontextmenu = e => {
		e.preventDefault();
		temp.remove();
		document.onkeydown = tempOnkeydown;
		isUploadOpened = false;
	};

	const tempOnkeydown = document.onkeydown;
	document.onkeydown = e => {
		if (e.key === 'Escape' || e.key === 'F3') {
			e.preventDefault();
			temp.remove();
			document.onkeydown = tempOnkeydown;
			isUploadOpened = false;
		}
	}

	const tempArt = temp.querySelector('article');
	const tempDiv = temp.querySelector('div');
	const tempInp = document.createElement('input');
	tempArt.appendChild(tempInp);

	tempInp.type = 'file';

	tempDiv.onclick = () => tempInp.click();
	tempInp.onchange = e => loadFile(e.target.files[0]);

	tempDiv.ondragover = e => {
		e.preventDefault();
		tempDiv.classList.add('drag-over');
	};
	tempDiv.ondragleave = () => tempDiv.classList.remove('drag-over');
	tempDiv.ondrop = e => {
		e.preventDefault();
		temp.remove();
		document.onkeydown = tempOnkeydown;
		isUploadOpened = false;
		loadFile(e.dataTransfer.files[0]);
	};
};

compBtn.onclick = () => alert('Compiling');

function loadFile(file) {
	if (!file) return;

	if (!file.name.endsWith('.ks')) {
		alert('Выберите файл с расширением .ks');
		return;
	}

	const reader = new FileReader();

	reader.onload = r => {
		if (code.value.trim().length > 0) {
			const tempConf = confirm('Файл не пуст. Хотите сохранить файл перед открытием другого?');

			if (tempConf) downloadBtn.click();
		}

		code.value = r.target.result;
		code.oninput();
	};

	reader.readAsText(file);
}
