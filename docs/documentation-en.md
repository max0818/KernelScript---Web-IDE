# KernelScript Documentation

**Status:** Active Development

---

## 📌 About the Language

KernelScript (KS) is a statically typed programming language with modular architecture and its own web-based development environment.

---

## 📦 Data Types

|Type|Description|
|-|-|
|`any`|Automatic type inference|
|`bool`|Boolean (`true` / `false`)|
|`int`|Integer number|
|`float`|Floating-point number|
|`string`|Text string|
|`array<type>`|Array with element type|
|`object<type>`|Object|
|`function`|Function|

---

## 🧩 Values

- `null` — empty value
- `NaN` — not a number
- `Infinity` — infinity

---

## 📦 Variables and Constants

### Syntax

```
var name
var name: type
var name = value
var name: type = value

const name = value
const name: type = value
```

### Examples

```
var x: int = 10
const PI: float = 3.14
var name = "KernelScript"
```

---

## 📚 Arrays and Objects

```
var arr: array<int> = [1, 2, 3]
var obj: object = { name: "KS", license: "MIT" }
```

---

## ➗ Operators

### Arithmetic
`+`, `-`, `*`, `/`, `%`, `**`

### Comparison
`==`, `!=`, `<`, `>`, `<=`, `>=`

### Logical
`and`, `or`, `not`

### Assignment
`=`, `+=`, `-=`, `*=`, `/=`, `++`, `--`

### Bitwise
`&`, `|`, `<<`, `>>`

---

## 🔁 Conditional Statements

### if / elif / else

```
if (x > 10) {
    print("x is greater than 10")
}

elif (x == 10) {
    print("x equals 10")
}

else {
    print("x is less than 10")
}
```

### match / case

```
match (x) {
    case (1) {
        print("One")
    }

    case (2) {
        print("Two")
    }

    case _ {
        print("Other")
    }
}
```

---

## 🔄 Loops

### while

```
var i = 0
while (i < 5) {
    print(i)
    i++
}
```

### break

```
while (true) {
    if (x == 0) {
        break
    }
}
```

---

## ⚙️ Functions

### Syntax

```
# Standard function

fn name(args): type {
    ...
    return value
    ...
}


# Function in variable

var name: function = fn(args): type {
    ...
    return value
    ...
}
```

### Example

```
fn add(a: int, b: int): int {
    return a + b
}
```

### Features

- `...args` — rest parameter (any number of arguments)
- ` : type` — return type annotation

---

## 🏛️ Classes

### Base Class

```
class Animal {
    private static secret: int = 1234
    static sayEnd: string = " says hello"

    name: string

    init(name: string) {
        this.name = name
    }

    speak() {
        print(`${this.name}: ${Animal.sayEnd}`)
    }
}
```

### Inheritance

```
class Dog extends Animal {
    init(name: string) {
        super(name)
    }
}
```

### Methods and Fields

- `init` — constructor
- `this` — reference to the current object
- `super` — call parent constructor/method
- `static` — static fields and methods
- `private` — private fields

---

## 🚩 Flags

Flags are declared at the top of the file.

### Flag List

|Flag|Description|
|-|-|
|`Typing`|Enforce explicit type declarations|
|`Console`|`print`, `input`, `clear`|
|`Math`|Mathematical functions and constants|
|`String`|String methods|
|`Array`|Array methods|
|`Object`|Object methods|
|`JSON`|`stringify`, `parse`|
|`Navigator`|Date, system, devices|
|`CPU`|Processor operations|
|`RAM`|Memory operations|

---

## 📌 Special Notes

- `int` to `float` — allowed (safe widening)
- `Typing` flag requires explicit type annotations
- `;` — statement separator (optional)

---

## 🧪 Example Programs

### Standard Program

```
flag Console
flag Math
flag Typing

fn circleArea(r: float): float {
    return Math.PI * r ** 2
}

var radius: float = 5
var area: float = circleArea(radius)

print(`Radius: ${radius}`)
print("Circle area: " + area)

/*
Console output:

Radius: 5.0
Circle area: 78.53981633974483

*/
```

### One‑liner

```
flag Console; while (true) { print('Your value: ' + input('Enter a value: ')) }
```

---

## 📚 Methods by Flag

### Console
- `print(...value)` — output
- `input(text)` — input
- `clear()` — clear console

### Math
- `sqrt(x)` — square root
- `cbrt(x)` — cube root
- `random()` — random number from 0 to 1
- `ceil` — round up
- `round(x)` — smart rounding
- `floor(x)` — round down
- `min(...x)` — minimum
- `max(...x)` — maximum
- `PI` — π constant
- `E` — Euler's number
- `toInt(x)` — convert to `int`
- `toFloat(x)` — convert to `float`

### String (in development)
- `slice(start, end)` — extract substring
- `includes(sub)` — check if contains substring
- `repeat(n)` — repeat string n times
- `indexOf(sub, startPos)` — get index from the beginning
- `lastIndexOf(sub, startPos)` — get index from the end
- `toUpperCase()` — convert to uppercase
- `toLowerCase()` — convert to lowercase
- `toString(value)` — convert to string
- `size` — string length

### Array (in development)
- `includes(value)` — check if contains value
- `indexOf(value, startPos)` — get index from the beginning
- `lastIndexOf(value, startPos)` — get index from the end
- `push(value)` — append to end
- `pop()` — remove last element
- `copy()` — full copy
- `delete(index)` — remove element at index
- `typeOfArray()` — unified type of elements
- `sort()` — sort array
- `forEach(func)` — iterate over elements
- `size` — array length

### Object (in development)
- `getKeys()` — get all keys
- `getValues()` — get all values
- `getAll()` — get all fields
- `copy()` — full copy
- `in(key)` — check if key exists
- `delete(key)` — remove field by key
- `freeze()` — make object immutable
- `size` — number of fields

### JSON (in development)
- `stringify(obj)` — convert object to JSON string
- `parse(str)` — parse JSON string to object

### Navigator (in development)
- `System` — system operations and capabilities
- `Graphical` — graphics operations
- `FileSystem` — file system operations

### CPU (in development)
- `info()` — processor information
- `thread()` — thread operations
- `core()` — core operations
- `free()` — clear threads
- `call(address)` — CPU call
- `asm(code)` — inline assembly

### RAM (in development)
- `disableAutoFree()` — disable automatic garbage collection
- `info()` — memory information
- `read(address, size)` — read from memory
- `write(address, data)` — write to memory
- `free(address)` — free memory

---

## 📜 License

### Project created by:

- Author, Lead Developer and Owner — max0818
- Programmer and Documentation Author — DeepSeek

#### 2026.
