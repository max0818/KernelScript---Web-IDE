// Console by max0818
class Console {
	constructor(element) {
		this.element = element;
	}

	print(...value) {
		if (value.length > 0) {
			if (this.element.innerHTML.length > 0) this.element.innerHTML += '<br>';

			for (let i = 0; i < value.length; i++) {
				this.element.innerHTML += value[i];

				if (i + 1 < value.length) this.element.innerHTML += ' ';
			}
		}
	}

	input(value) {
		this.element.innerHTML += value;

		let temp = prompt(value);
		if (temp === null) temp = '';

		this.element.innerHTML += '<br>' + temp;

		return temp;
	}

	clear() {
		this.element.innerHTML = '';
	}
}

const debugConsoleBody = document.querySelector('.console');

// DebugConsole by max0818
class DebugConsole extends Console {
	constructor() {
		const resize = debugConsoleBody.querySelector('.console-resize');
		const buttons = debugConsoleBody.getElementsByTagName('button');
		const value = debugConsoleBody.querySelector('.console-value');

		const copy = buttons[0];
		const close = buttons[1];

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

		copy.onclick = () => navigator.clipboard.writeText(this.element.innerText);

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
