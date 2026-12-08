const API_URL = "http://127.0.0.1:8000";
let currentUser = null;
let currentQuestions = [];
let currentQIndex = 0;
let activeQuizLevel = 1;
let isDailyQuiz = false;
let isPracticeQuiz = false;
let isWeeklyQuiz = false;
let weeklyStatusCache = { unlocked: false, completed_this_week: false };

// QUIZ STATE VARIABLES
let isWaitingForNext = false;
let quizStreak = 0;
let originalQuestionsCount = 0;
let firstAttemptScore = 0;
let originalQuestions = [];
let feedbackTimeoutId = null;
let hintUsedForQuestion = false;

// WEB AUDIO MICRO-SOUNDS ENGINE
let soundEnabled = localStorage.getItem('pixelpath_sfx') !== 'false';
let sharedAudioCtx = null;

function getAudioCtx() {
    if (!sharedAudioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
}

function playSfx(type) {
    if (!soundEnabled) return;
    try {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;

        const playTone = (freqStart, freqEnd, duration, gainPeak, wave = 'sine', offset = 0) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = wave;
            osc.frequency.setValueAtTime(freqStart, now + offset);
            if (freqEnd && freqEnd !== freqStart) {
                osc.frequency.exponentialRampToValueAtTime(freqEnd, now + offset + duration);
            }
            gain.gain.setValueAtTime(0.0001, now + offset);
            gain.gain.linearRampToValueAtTime(gainPeak, now + offset + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + offset);
            osc.stop(now + offset + duration + 0.02);
        };

        if (type === 'click') {
            playTone(640, 820, 0.045, 0.035, 'sine');
        } else if (type === 'hint') {
            playTone(523.25, 659.25, 0.09, 0.045, 'triangle');
            playTone(783.99, 783.99, 0.11, 0.04, 'sine', 0.06);
        } else if (type === 'correct') {
            playTone(523.25, 523.25, 0.09, 0.055, 'triangle', 0);
            playTone(659.25, 659.25, 0.1, 0.055, 'triangle', 0.06);
            playTone(783.99, 1046.5, 0.16, 0.06, 'sine', 0.12);
        } else if (type === 'wrong') {
            playTone(210, 165, 0.11, 0.055, 'triangle', 0);
            playTone(160, 120, 0.14, 0.05, 'triangle', 0.08);
        } else if (type === 'levelup') {
            playTone(523.25, 523.25, 0.09, 0.055, 'triangle', 0);
            playTone(659.25, 659.25, 0.09, 0.055, 'triangle', 0.07);
            playTone(783.99, 783.99, 0.1, 0.06, 'triangle', 0.14);
            playTone(1046.5, 1046.5, 0.24, 0.065, 'sine', 0.21);
        }
    } catch (e) { /* AudioContext blocked or unsupported */ }
}

function syncSoundButtons() {
    const iconHtml = soundEnabled
        ? '<i class="fas fa-volume-up"></i>'
        : '<i class="fas fa-volume-mute text-zinc-500"></i>';
    ['sound-toggle-btn', 'quiz-sound-btn'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.innerHTML = iconHtml;
    });
}

function toggleSound() {
    soundEnabled = !soundEnabled;
    localStorage.setItem('pixelpath_sfx', soundEnabled ? 'true' : 'false');
    syncSoundButtons();
    if (soundEnabled) playSfx('click');
    showToast(soundEnabled ? 'Sound effects enabled.' : 'Sound effects muted.', 'info');
}

document.addEventListener('DOMContentLoaded', syncSoundButtons);

// SWOT ANALYSIS TELEMETRY
let questionAttemptTelemetry = {};
let swotDataCache = null;

const THEMES = {
    emerald: { name: "Emerald System", cost: 0, icon: "fa-leaf" },
    amber: { name: "Amber Override", cost: 200, icon: "fa-fire" },
    cyan: { name: "Cyan Protocol", cost: 500, icon: "fa-water" },
    fuchsia: { name: "Fuchsia Inject", cost: 1000, icon: "fa-brain" }
};

const levelTitles = [
    "Python Syntax", "Python Comments", "Python Variables", "Python Data Types", 
    "Python Numbers", "Python Casting", "Python Strings", "Python Booleans", 
    "Python Operators", "Python Lists", "Python Tuples", "Python Sets", 
    "Python Dictionaries", "Python If...Else", "Python While Loops", "Python For Loops", 
    "Python Functions", "Python Lambda", "Python Arrays", "Classes & Objects", 
    "Python Inheritance", "Python Iterators", "Python Polymorphism", "Python Scope", 
    "Python Modules", "Python Dates", "Python Math", "Python JSON", 
    "Python RegEx", "Python Try...Except"
];

const guidebookData = [
    // 1. Python Syntax
    `<p class="mb-2"><strong class="text-white">Python Indentation:</strong> Indentation refers to the spaces at the beginning of a code line. Where other languages like C++ or Java use curly brackets <code>{}</code> to define blocks of code, Python heavily relies on indentation.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">if 5 > 2:<br>&nbsp;&nbsp;&nbsp;&nbsp;print("Five is greater than two!")<br>&nbsp;&nbsp;&nbsp;&nbsp;print("This is in the same block.")</code></div>
     <p class="mb-2"><strong class="text-white">Syntax Rules:</strong> You must use the same number of spaces in the same block of code, otherwise Python will raise an <code>IndentationError</code>. Four spaces is the standard convention.</p>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">x = 10<br>y = 20<br>if x < y:<br>&nbsp;&nbsp;&nbsp;&nbsp;print("Correct") # 4 spaces<br># print("Wrong") &lt;-- Missing indentation causes error</code></div>`,

    // 2. Python Comments
    `<p class="mb-2"><strong class="text-white">Creating Comments:</strong> Comments start with a <code class="text-amber-400 font-bold">#</code>. Python ignores them entirely during execution. They are critical for explaining logic and leaving notes for other developers.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold"># This is a single-line comment<br>print("Hello, World!") # This is an inline comment</code></div>
     <p class="mb-2"><strong class="text-white">Multiline Comments (Docstrings):</strong> Python doesn't have a dedicated multiline comment syntax, but it ignores unassigned string literals. You can use triple quotes (<code class="text-amber-400 font-bold">"""</code> or <code class="text-amber-400 font-bold">'''</code>) for extended explanations.</p>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">"""<br>This is a block of text<br>acting as a multiline comment.<br>Often used for module documentation.<br>"""</code></div>`,

    // 3. Python Variables
    `<p class="mb-2"><strong class="text-white">Creating Variables:</strong> Variables act as containers for data. You do not need to declare their type beforehand; they are created the moment you assign a value using <code class="text-amber-400 font-bold">=</code>.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">name = "Alice"  # string<br>age = 30        # integer</code></div>
     <p class="mb-2"><strong class="text-white">Variable Naming Rules:</strong> Must start with a letter or underscore. They are case-sensitive (<code>age</code>, <code>Age</code>, <code>AGE</code> are three different variables). Cannot be Python keywords like <code>if</code>, <code>for</code>, or <code>class</code>.</p>
     <p class="mb-2"><strong class="text-white">Multiple Assignment & Unpacking:</strong> Python allows powerful assignment techniques.</p>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">x, y, z = "Apple", "Banana", "Cherry" # Unpacking<br>a = b = c = "Orange"                  # Chain assignment</code></div>`,

    // 4. Python Data Types
    `<p class="mb-2"><strong class="text-white">Built-in Data Types:</strong> Everything in Python is an object. Standard types include:</p>
     <ul class="list-disc ml-5 space-y-1 mb-2">
        <li>Text: <code class="text-amber-400 font-bold">str</code></li>
        <li>Numeric: <code class="text-amber-400 font-bold">int, float, complex</code></li>
        <li>Sequence: <code class="text-amber-400 font-bold">list, tuple, range</code></li>
        <li>Mapping: <code class="text-amber-400 font-bold">dict</code></li>
        <li>Set: <code class="text-amber-400 font-bold">set, frozenset</code></li>
        <li>Boolean: <code class="text-amber-400 font-bold">bool</code></li>
     </ul>
     <p class="mb-2">Inspect any variable's type using the <code class="text-amber-400 font-bold">type()</code> function, or check inheritance with <code class="text-amber-400 font-bold">isinstance()</code>.</p>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">x = 5<br>print(type(x))             # &lt;class 'int'&gt;<br>print(isinstance(x, int))  # True</code></div>`,

    // 5. Python Numbers
    `<p class="mb-2"><strong class="text-white">Numeric Types in Detail:</strong></p>
     <ul class="list-disc ml-5 space-y-1 mb-2">
        <li><code class="text-amber-400 font-bold">int</code>: Whole numbers, positive or negative, of unlimited length. (e.g., <code>x = 987654321</code>).</li>
        <li><code class="text-amber-400 font-bold">float</code>: Floating-point numbers with decimals or scientific <code>e</code>. (e.g., <code>y = 3.14</code>, <code>z = -87.7e100</code>).</li>
        <li><code class="text-amber-400 font-bold">complex</code>: Written with a <code>j</code> as the imaginary part. (e.g., <code>c = 3+5j</code>).</li>
     </ul>
     <p class="mb-2"><strong class="text-white">Random Numbers:</strong> Python does not have a native random function, but relies on the built-in <code>random</code> module.</p>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">import random<br>print(random.randrange(1, 10)) # Returns int between 1 and 9</code></div>`,

    // 6. Python Casting
    `<p class="mb-2"><strong class="text-white">Casting (Type Conversion):</strong> Explicitly converts variables from one data type to another using constructor functions.</p>
     <ul class="list-disc ml-5 space-y-1 mb-2">
        <li><code class="text-amber-400 font-bold">int()</code>: Converts floats (by truncating decimals) and numeric strings to integers.</li>
        <li><code class="text-amber-400 font-bold">float()</code>: Converts integers and strings to floating point numbers.</li>
        <li><code class="text-amber-400 font-bold">str()</code>: Converts numerical types (and objects) into strings.</li>
     </ul>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">x = int(2.8)    # x becomes 2<br>y = float("3")  # y becomes 3.0<br>z = str(3.0)    # z becomes '3.0'</code></div>`,

    // 7. Python Strings
    `<p class="mb-2"><strong class="text-white">String Manipulation:</strong> Strings are arrays of bytes representing Unicode characters. You can access individual characters using zero-based index brackets.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">txt = "Hello, World!"<br>print(txt[0])    # 'H'<br>print(txt[2:5])  # 'llo' (Slicing)</code></div>
     <p class="mb-2"><strong class="text-white">Useful Methods:</strong></p>
     <ul class="list-disc ml-5 space-y-1 mb-2">
        <li><code class="text-amber-400 font-bold">txt.upper()</code> / <code class="text-amber-400 font-bold">txt.lower()</code>: Case formatting.</li>
        <li><code class="text-amber-400 font-bold">txt.strip()</code>: Removes leading/trailing whitespace.</li>
        <li><code class="text-amber-400 font-bold">txt.split(",")</code>: Splits into a list at the comma.</li>
     </ul>
     <p><strong class="text-white">F-Strings (Python 3.6+):</strong> Prefix with <code>f</code> to embed variables dynamically: <code class="text-amber-400 font-bold">f"I am {age} years old"</code>.</p>`,

    // 8. Python Booleans
    `<p class="mb-2"><strong class="text-white">Booleans:</strong> Represent a binary state: <code class="text-amber-400 font-bold">True</code> or <code class="text-amber-400 font-bold">False</code>. Used extensively in control flow.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">print(10 > 9)  # True<br>print(10 == 9) # False</code></div>
     <p class="mb-2"><strong class="text-white">Truthy vs Falsy:</strong> Most values evaluate to <code>True</code> if they contain data. Only empty or zero values evaluate to <code>False</code>.</p>
     <ul class="list-disc ml-5 space-y-1">
        <li><strong>Truthy:</strong> <code>"Hello"</code>, <code>15</code>, <code>["apple"]</code>, <code>True</code></li>
        <li><strong>Falsy:</strong> <code>""</code>, <code>0</code>, <code>[]</code>, <code>{}</code>, <code>()</code>, <code>None</code>, <code>False</code></li>
     </ul>`,

    // 9. Python Operators
    `<p class="mb-2"><strong class="text-white">Operator Categories:</strong></p>
     <ul class="list-disc ml-5 space-y-1 mb-2">
        <li><strong>Arithmetic:</strong> <code>+, -, *, /, % (modulus), ** (exponent), // (floor division)</code></li>
        <li><strong>Comparison:</strong> <code>==, !=, >, <, >=, <=</code></li>
        <li><strong>Logical:</strong> <code>and, or, not</code></li>
        <li><strong>Identity:</strong> <code>is</code> (same object in memory), <code>is not</code></li>
        <li><strong>Membership:</strong> <code>in</code> (sequence contains value), <code>not in</code></li>
     </ul>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">x = ["apple"]<br>y = ["apple"]<br>print(x == y) # True (same value)<br>print(x is y) # False (different memory object)</code></div>`,

    // 10. Python Lists
    `<p class="mb-2"><strong class="text-white">Lists:</strong> Created with square brackets <code class="text-amber-400 font-bold">[]</code>. They are ordered, mutable (changeable), and allow duplicate values.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">fruits = ["apple", "banana", "cherry"]<br>fruits[1] = "mango"  # Replaces 'banana'</code></div>
     <p class="mb-2"><strong class="text-white">List Methods:</strong></p>
     <ul class="list-disc ml-5 space-y-1 mb-2">
        <li><code class="text-amber-400 font-bold">append(x)</code>: Adds to the end of the list.</li>
        <li><code class="text-amber-400 font-bold">extend(list2)</code>: Merges another list into the current one.</li>
        <li><code class="text-amber-400 font-bold">pop(i)</code>: Removes and returns element at index <code>i</code> (or last if empty).</li>
     </ul>
     <p><strong class="text-white">List Comprehension:</strong> A shorter syntax for creating lists: <code class="text-amber-400 font-bold">[x for x in fruits if "a" in x]</code></p>`,

    // 11. Python Tuples
    `<p class="mb-2"><strong class="text-white">Tuples:</strong> Created with round brackets <code class="text-amber-400 font-bold">()</code>. They are ordered and <strong>immutable</strong>. Once created, you cannot add, change, or remove items.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">my_tuple = ("apple", "banana", "cherry")<br># my_tuple[0] = "orange" &lt;-- This raises a TypeError</code></div>
     <p class="mb-2"><strong class="text-white">Single-Item Tuples:</strong> Must include a trailing comma, otherwise Python interprets it as a mathematical parenthesis.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">valid_tuple = ("apple",)<br>not_a_tuple = ("apple") # Evaluates to string</code></div>
     <p>Tuples are more memory-efficient than lists and are often used to return multiple values from functions.</p>`,

    // 12. Python Sets
    `<p class="mb-2"><strong class="text-white">Sets:</strong> Created with curly brackets <code class="text-amber-400 font-bold">{}</code>. Sets are unordered, unindexed, and <strong>do not allow duplicate values</strong>.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">my_set = {"apple", "banana", "apple"}<br>print(my_set) # Output: {'banana', 'apple'}</code></div>
     <p class="mb-2"><strong class="text-white">Core Methods:</strong></p>
     <ul class="list-disc ml-5 space-y-1">
        <li><code class="text-amber-400 font-bold">add(item)</code>: Adds a single item.</li>
        <li><code class="text-amber-400 font-bold">remove(item)</code>: Removes item (raises KeyError if missing). <code class="text-amber-400 font-bold">discard(item)</code> is safer.</li>
        <li><code class="text-amber-400 font-bold">set1.union(set2)</code> / <code class="text-amber-400 font-bold">set1.intersection(set2)</code>: Classic set math operations.</li>
     </ul>`,

    // 13. Python Dictionaries
    `<p class="mb-2"><strong class="text-white">Dictionaries:</strong> Store data in <code>key:value</code> pairs using curly braces. Keys must be unique and immutable (like strings or tuples).</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">car = { "brand": "Ford", "model": "Mustang", "year": 1964 }<br>print(car["model"]) # "Mustang"</code></div>
     <p class="mb-2"><strong class="text-white">Dictionary Methods:</strong></p>
     <ul class="list-disc ml-5 space-y-1">
        <li><code class="text-amber-400 font-bold">car.get("color", "red")</code>: Fetches key safely, falls back to "red" if missing.</li>
        <li><code class="text-amber-400 font-bold">car.keys()</code> / <code class="text-amber-400 font-bold">car.values()</code>: Returns views of the dictionary's contents.</li>
        <li><code class="text-amber-400 font-bold">car.items()</code>: Returns a list of <code>(key, value)</code> tuples, ideal for looping.</li>
     </ul>`,

    // 14. Python If...Else
    `<p class="mb-2"><strong class="text-white">Conditional Branching:</strong> Uses <code class="text-amber-400 font-bold">if</code>, <code class="text-amber-400 font-bold">elif</code> (else if), and <code class="text-amber-400 font-bold">else</code> to control execution flow.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">if a > b:<br>&nbsp;&nbsp;&nbsp;&nbsp;print("a is greater")<br>elif a == b:<br>&nbsp;&nbsp;&nbsp;&nbsp;print("Equal")<br>else:<br>&nbsp;&nbsp;&nbsp;&nbsp;print("b is greater")</code></div>
     <p class="mb-2"><strong class="text-white">Ternary Operator:</strong> A shorthand for if-else logic on a single line:</p>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">status = "Adult" if age >= 18 else "Minor"</code></div>`,

    // 15. Python While Loops
    `<p class="mb-2"><strong class="text-white">While Loop:</strong> Repeats a block of code as long as a specified condition remains <code>True</code>.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">i = 1<br>while i < 6:<br>&nbsp;&nbsp;&nbsp;&nbsp;print(i)<br>&nbsp;&nbsp;&nbsp;&nbsp;i += 1</code></div>
     <p class="mb-2"><strong class="text-white">Loop Control Statements:</strong></p>
     <ul class="list-disc ml-5 space-y-1">
        <li><code class="text-amber-400 font-bold">break</code>: Completely exits the loop immediately.</li>
        <li><code class="text-amber-400 font-bold">continue</code>: Skips the remainder of the current iteration and jumps to the next evaluation.</li>
     </ul>`,

    // 16. Python For Loops
    `<p class="mb-2"><strong class="text-white">For Loop:</strong> Iterates over a sequence (list, tuple, string, dictionary, or a generator like range).</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">for x in ["apple", "banana", "cherry"]:<br>&nbsp;&nbsp;&nbsp;&nbsp;print(x)</code></div>
     <p class="mb-2"><strong class="text-white">The Range Function:</strong> <code class="text-amber-400 font-bold">range(start, stop, step)</code> generates numerical sequences.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">for i in range(2, 10, 2):<br>&nbsp;&nbsp;&nbsp;&nbsp;print(i) # Prints 2, 4, 6, 8</code></div>
     <p>Advanced iteration often uses <code class="text-amber-400 font-bold">enumerate()</code> to get both index and value.</p>`,

    // 17. Python Functions
    `<p class="mb-2"><strong class="text-white">Defining Functions:</strong> Use the <code class="text-amber-400 font-bold">def</code> keyword. Functions block code into reusable segments and use <code class="text-amber-400 font-bold">return</code> to output data.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">def greet(name, greeting="Hello"):<br>&nbsp;&nbsp;&nbsp;&nbsp;return f"{greeting}, {name}!"<br><br>print(greet("Alice")) # Output: Hello, Alice!</code></div>
     <p class="mb-2"><strong class="text-white">Arbitrary Arguments:</strong></p>
     <ul class="list-disc ml-5 space-y-1">
        <li><code class="text-amber-400 font-bold">*args</code>: Packs multiple positional arguments into a tuple.</li>
        <li><code class="text-amber-400 font-bold">**kwargs</code>: Packs multiple keyword arguments into a dictionary.</li>
     </ul>`,

    // 18. Python Lambda
    `<p class="mb-2"><strong class="text-white">Lambda Functions:</strong> Small, anonymous functions defined on a single line using the <code class="text-amber-400 font-bold">lambda</code> keyword. They can take any number of arguments but only have <strong>one expression</strong>.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">multiply = lambda a, b: a * b<br>print(multiply(5, 6)) # Output: 30</code></div>
     <p>Lambdas are incredibly powerful when used inside higher-order functions like <code class="text-amber-400 font-bold">map()</code> and <code class="text-amber-400 font-bold">filter()</code>.</p>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">nums = [1, 2, 3, 4]<br>evens = list(filter(lambda x: x % 2 == 0, nums))</code></div>`,

    // 19. Python Arrays
    `<p class="mb-2"><strong class="text-white">Arrays in Python:</strong> Python does not have built-in strict arrays; it uses <strong>Lists</strong> by default. However, for memory-efficient strict typing, Python offers the <code class="text-amber-400 font-bold">array</code> module.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">import array<br># 'i' represents a signed integer type code<br>arr = array.array('i', [1, 2, 3, 4])<br>arr.append(5)</code></div>
     <p>For multi-dimensional numerical arrays (like matrices) in data science, developers almost exclusively use the external <strong>NumPy</strong> library.</p>`,

    // 20. Python Classes & Objects
    `<p class="mb-2"><strong class="text-white">Object-Oriented Programming (OOP):</strong> Python relies on Classes (blueprints) and Objects (instantiated blueprints).</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">class Person:<br>&nbsp;&nbsp;&nbsp;&nbsp;def __init__(self, name, age):<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;self.name = name<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;self.age = age<br><br>&nbsp;&nbsp;&nbsp;&nbsp;def __str__(self):<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;return f"{self.name} is {self.age}"<br><br>p1 = Person("John", 36)<br>print(p1)</code></div>
     <p><code class="text-amber-400 font-bold">self</code> refers to the current instance of the class and is required as the first parameter in instance methods.</p>`,

    // 21. Python Inheritance
    `<p class="mb-2"><strong class="text-white">Inheritance:</strong> Allows a Child class to inherit all properties and methods from a Parent class.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">class Student(Person):<br>&nbsp;&nbsp;&nbsp;&nbsp;def __init__(self, name, age, year):<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;super().__init__(name, age) # Calls Parent constructor<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;self.graduation_year = year</code></div>
     <p>The <code class="text-amber-400 font-bold">super()</code> function makes the child class inherit all methods and properties from its parent dynamically, without naming the parent explicitly.</p>`,

    // 22. Python Iterators
    `<p class="mb-2"><strong class="text-white">The Iterator Protocol:</strong> Any object that implements <code class="text-amber-400 font-bold">__iter__()</code> and <code class="text-amber-400 font-bold">__next__()</code> is an iterator. Lists, tuples, dictionaries, and sets are all iterable objects.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">mytuple = ("apple", "banana")<br>myit = iter(mytuple)<br>print(next(myit)) # "apple"<br>print(next(myit)) # "banana"</code></div>
     <p>When creating custom iterables, you must raise <code class="text-amber-400 font-bold">StopIteration</code> in your <code class="text-amber-400 font-bold">__next__()</code> method to prevent infinite loops.</p>`,

    // 23. Python Polymorphism
    `<p class="mb-2"><strong class="text-white">Polymorphism:</strong> The concept of "many forms." It allows different classes to define methods with the same name. Python relies heavily on "Duck Typing" (if it walks like a duck, it is a duck).</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">class Car:<br>&nbsp;&nbsp;&nbsp;&nbsp;def move(self): print("Drive")<br><br>class Plane:<br>&nbsp;&nbsp;&nbsp;&nbsp;def move(self): print("Fly")<br><br>for vehicle in [Car(), Plane()]:<br>&nbsp;&nbsp;&nbsp;&nbsp;vehicle.move() # Works interchangeably</code></div>
     <p>The built-in <code class="text-amber-400 font-bold">len()</code> function is naturally polymorphic, working on strings, lists, and dicts.</p>`,

    // 24. Python Scope
    `<p class="mb-2"><strong class="text-white">Scope (LEGB Rule):</strong> Scope determines where a variable is accessible (Local, Enclosing, Global, Built-in).</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">x = 300 # Global Scope<br><br>def myfunc():<br>&nbsp;&nbsp;&nbsp;&nbsp;x = 200 # Local Scope (hides global x)<br>&nbsp;&nbsp;&nbsp;&nbsp;print(x)<br>myfunc()  # Prints 200<br>print(x)  # Prints 300</code></div>
     <p>Use the <code class="text-amber-400 font-bold">global</code> keyword to modify a global variable from inside a local function block, and <code class="text-amber-400 font-bold">nonlocal</code> to modify an enclosing function's variable.</p>`,

    // 25. Python Modules
    `<p class="mb-2"><strong class="text-white">Modules:</strong> A module is simply a file containing Python code (functions, classes, variables) that you want to include in an application.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">import mymodule as mx             # Aliasing<br>from mymodule import specific_fn  # Direct import</code></div>
     <p class="mb-2">If you want to run a module directly OR import it safely, use the main block guard:</p>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">if __name__ == "__main__":<br>&nbsp;&nbsp;&nbsp;&nbsp;print("Executing as standalone script")</code></div>`,

    // 26. Python Dates
    `<p class="mb-2"><strong class="text-white">Datetime Module:</strong> Python handles dates and times via the built-in <code class="text-amber-400 font-bold">datetime</code> module.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">import datetime<br>now = datetime.datetime.now()<br>print(now.year)</code></div>
     <p class="mb-2"><strong class="text-white">Formatting (strftime):</strong> Converts datetime objects into readable strings.</p>
     <ul class="list-disc ml-5 space-y-1 mb-2">
        <li><code>%Y</code>: 4-digit Year (2026)</li>
        <li><code>%B</code>: Full Month Name (October)</li>
        <li><code>%d</code>: Day of Month (06)</li>
     </ul>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">print(now.strftime("%B %d, %Y")) # Output: October 06, 2026</code></div>`,

    // 27. Python Math
    `<p class="mb-2"><strong class="text-white">Built-in Math Operations:</strong> Native functions include <code class="text-amber-400 font-bold">min(x, y)</code>, <code class="text-amber-400 font-bold">max(x, y)</code>, <code class="text-amber-400 font-bold">abs(-7.25)</code>, and <code class="text-amber-400 font-bold">pow(4, 3)</code>.</p>
     <p class="mb-2"><strong class="text-white">The Math Module:</strong> For extended mathematical operations, import <code class="text-amber-400 font-bold">math</code>.</p>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">import math<br>print(math.sqrt(64))  # 8.0<br>print(math.ceil(1.4)) # 2 (Rounds up)<br>print(math.floor(1.4))# 1 (Rounds down)<br>print(math.pi)        # 3.14159265...</code></div>`,

    // 28. Python JSON
    `<p class="mb-2"><strong class="text-white">JSON Parsing:</strong> JSON is heavily used in web APIs. Python handles it effortlessly with the <code class="text-amber-400 font-bold">json</code> module.</p>
     <p class="mb-2"><strong class="text-white">Parse JSON to Python (Loads):</strong></p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">import json<br>x_json = '{"name":"John", "age":30}'<br>y_dict = json.loads(x_json)<br>print(y_dict["age"]) # 30</code></div>
     <p class="mb-2"><strong class="text-white">Convert Python to JSON (Dumps):</strong></p>
     <div class="bg-zinc-900 p-2 rounded"><code class="text-amber-400 font-bold">x_dict = {"name": "John", "age": 30}<br>y_json = json.dumps(x_dict, indent=4) # Pretty-print</code></div>`,

    // 29. Python RegEx
    `<p class="mb-2"><strong class="text-white">Regular Expressions (re):</strong> A sequence of characters forming a search pattern, imported via <code class="text-amber-400 font-bold">re</code>.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">import re<br>txt = "The rain in Spain"<br>x = re.search("^The.*Spain$", txt) # Checks if starts with 'The' and ends with 'Spain'</code></div>
     <p class="mb-2"><strong class="text-white">Core Methods:</strong></p>
     <ul class="list-disc ml-5 space-y-1">
        <li><code class="text-amber-400 font-bold">re.findall(pattern, string)</code>: Returns a list of all matches.</li>
        <li><code class="text-amber-400 font-bold">re.sub(pattern, replacement, string)</code>: Replaces occurrences.</li>
        <li><code class="text-amber-400 font-bold">re.split(pattern, string)</code>: Splits the string where the pattern matches.</li>
     </ul>`,

    // 30. Python Try...Except
    `<p class="mb-2"><strong class="text-white">Error Handling:</strong> Catching and handling exceptions prevents your application from crashing unexpectedly.</p>
     <div class="bg-zinc-900 p-2 rounded mb-2"><code class="text-amber-400 font-bold">try:<br>&nbsp;&nbsp;&nbsp;&nbsp;print(x)<br>except NameError:<br>&nbsp;&nbsp;&nbsp;&nbsp;print("Variable x is not defined")<br>except Exception as e:<br>&nbsp;&nbsp;&nbsp;&nbsp;print(f"General error: {e}")<br>finally:<br>&nbsp;&nbsp;&nbsp;&nbsp;print("Try/Except block finished.")</code></div>
     <p><strong class="text-white">Raising Exceptions:</strong> Use the <code class="text-amber-400 font-bold">raise</code> keyword to intentionally throw an error based on your own condition (e.g., <code class="text-amber-400 font-bold">raise ValueError("Number cannot be negative")</code>).</p>`
];

document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const quizScreen = document.getElementById('quiz-screen');
        if (quizScreen && !quizScreen.classList.contains('hidden')) {
            e.preventDefault();
            handleNextQuestion();
        }
    } else if (e.key === 'Escape') {
        closeAllLandingModals();
    }
});

function openAuthModal(showRegister) {
    closeLandingDrawer();
    toggleAuthMode(showRegister);
    const modal = document.getElementById('auth-modal');
    if (modal) modal.classList.remove('hidden');
    const targetInput = document.getElementById(showRegister ? 'reg-username' : 'login-username');
    if (targetInput) setTimeout(() => targetInput.focus(), 50);
}

function closeAuthModal() {
    const modal = document.getElementById('auth-modal');
    if (modal) modal.classList.add('hidden');
}

function openLandingDrawer(mode) {
    closeAuthModal();
    const modal = document.getElementById('landing-info-modal');
    const titleEl = document.getElementById('landing-info-title');
    const bodyEl = document.getElementById('landing-info-body');
    if (!modal || !titleEl || !bodyEl) return;

    if (mode === 'curriculum') {
        titleEl.innerHTML = '<i class="fas fa-layer-group text-theme-400 mr-2"></i> 30 Python Modules';
        bodyEl.innerHTML = `
            <p class="text-zinc-400 mb-3">Progressive syntax mastery from fundamentals to error handling:</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${levelTitles.map((title, idx) => `
                    <div class="bg-[#090b0d] border border-zinc-800 px-3 py-2 flex items-center gap-2.5">
                        <span class="text-theme-400 font-bold text-xs">${String(idx + 1).padStart(2, '0')}</span>
                        <span class="text-zinc-200 text-xs">${title}</span>
                    </div>
                `).join('')}
            </div>
        `;
    } else {
        titleEl.innerHTML = '<i class="fas fa-chart-pie text-theme-400 mr-2"></i> Telemetry at a Glance';
        bodyEl.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="bg-[#090b0d] border border-zinc-800 p-4">
                    <div class="text-theme-400 font-bold mb-1 uppercase text-xs"><i class="fas fa-chart-pie mr-1.5"></i> SWOT Analytics</div>
                    <p class="text-zinc-400 text-xs leading-relaxed">Tracks first-try passes, retry recoveries, and retention threats per module.</p>
                </div>
                <div class="bg-[#090b0d] border border-zinc-800 p-4">
                    <div class="text-theme-400 font-bold mb-1 uppercase text-xs"><i class="fas fa-bolt mr-1.5"></i> Daily Missions &amp; Practice</div>
                    <p class="text-zinc-400 text-xs leading-relaxed">2x XP daily challenges and randomized review streams from cleared modules.</p>
                </div>
                <div class="bg-[#090b0d] border border-zinc-800 p-4">
                    <div class="text-theme-400 font-bold mb-1 uppercase text-xs"><i class="fas fa-store mr-1.5"></i> Terminal Shop</div>
                    <p class="text-zinc-400 text-xs leading-relaxed">Unlock Emerald, Amber, Cyan, and Fuchsia interface overrides with earned XP.</p>
                </div>
                <div class="bg-[#090b0d] border border-zinc-800 p-4">
                    <div class="text-theme-400 font-bold mb-1 uppercase text-xs"><i class="fas fa-shield-alt mr-1.5"></i> Global Leaderboard</div>
                    <p class="text-zinc-400 text-xs leading-relaxed">Compare module progression, streaks, and total XP against other learners.</p>
                </div>
            </div>
        `;
    }

    modal.classList.remove('hidden');
}

function closeLandingDrawer() {
    const modal = document.getElementById('landing-info-modal');
    if (modal) modal.classList.add('hidden');
}

function closeAllLandingModals() {
    closeAuthModal();
    closeLandingDrawer();
}

function toggleAuthMode(showRegister) {
    const regForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    document.getElementById('portal-subtitle').innerText = showRegister ? "System Registration" : "System Authentication";
    regForm.classList.toggle('hidden', !showRegister);
    loginForm.classList.toggle('hidden', showRegister);
}

function logout() {
    currentUser = null;
    document.body.className = "theme-emerald text-zinc-300 font-sans min-h-screen relative overflow-hidden antialiased";
    closeAllLandingModals();
    document.getElementById('app-dashboard').classList.add('hidden');
    document.getElementById('login-portal').classList.remove('hidden');
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const styles = {
        error: {
            border: 'border-rose-500/70',
            bg: 'bg-[#120b0e]/95',
            icon: 'fa-exclamation-triangle text-rose-400',
            label: 'SYS_ERROR'
        },
        success: {
            border: 'border-theme-400/70',
            bg: 'bg-[#0b1312]/95',
            icon: 'fa-check-circle text-theme-400',
            label: 'SYS_OK'
        },
        warning: {
            border: 'border-amber-400/70',
            bg: 'bg-[#13100a]/95',
            icon: 'fa-bolt text-amber-400',
            label: 'NOTICE'
        },
        info: {
            border: 'border-theme-500/60',
            bg: 'bg-[#0b0f12]/95',
            icon: 'fa-terminal text-theme-400',
            label: 'TELEMETRY'
        }
    }[type] || {
        border: 'border-theme-500/60',
        bg: 'bg-[#0b0f12]/95',
        icon: 'fa-terminal text-theme-400',
        label: 'TELEMETRY'
    };

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto ${styles.bg} border ${styles.border} px-4 py-3 shadow-glow backdrop-blur-md flex items-start gap-3 animate-toast`;
    toast.innerHTML = `
        <i class="fas ${styles.icon} mt-0.5 text-sm flex-shrink-0"></i>
        <div class="flex-1 min-w-0 font-mono">
            <div class="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">${styles.label}</div>
            <div class="text-xs text-white leading-snug break-words">${message}</div>
        </div>
        <button onclick="this.parentElement.remove()" class="text-zinc-500 hover:text-white text-xs ml-1"><i class="fas fa-times"></i></button>
    `;

    container.appendChild(toast);
    setTimeout(() => {
        if (!toast.parentElement) return;
        toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(16px)';
        setTimeout(() => toast.remove(), 260);
    }, 3600);
}

async function authRequest(endpoint, body) {
    try {
        const res = await fetch(`${API_URL}/users/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Authentication failed.");
        currentUser = data;
        showToast(endpoint === 'register' ? 'Account initialized.' : 'Connection established.', 'success');
        enterDashboard();
    } catch (err) { showToast(err.message, 'error'); }
}

function handleRegister() {
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value.trim();
    if (!username || !email || !password) {
        return showToast("Please fill in username, email, and password.", "warning");
    }
    authRequest("register", { username, email, password });
}

function handleLogin() {
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value.trim();
    if (!username || !password) {
        return showToast("Please enter both username and password.", "warning");
    }
    authRequest("login", { username, password });
}

function enterDashboard() {
    closeAllLandingModals();
    document.getElementById('login-portal').classList.add('hidden');
    document.getElementById('app-dashboard').classList.remove('hidden');
    
    document.getElementById('quiz-screen').classList.add('hidden');
    document.getElementById('results-screen').classList.add('hidden');
    
    navTo('view-learn'); 
    refreshUI();
}

function navTo(viewId) {
    playSfx('click');
    document.querySelectorAll('.app-view').forEach(el => el.classList.add('hidden'));
    document.getElementById(viewId).classList.remove('hidden');

    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`nav-${viewId}`).classList.add('active');

    if(viewId === 'view-quests') { checkDailyStatus(); checkWeeklyStatus(); }
    if(viewId === 'view-shop') renderShopItems();
    if(viewId === 'view-leaderboard') loadLeaderboard();
    if(viewId === 'view-profile') loadProfile();
    if(viewId === 'view-swot') loadSwotAnalysis();
}

function updateDashboardHeader() {
    if (!currentUser) return;
    let rawLevel = parseInt(currentUser.level) || 1;
    let displayLevel = Math.min(30, rawLevel);
    let completedModules = Math.min(30, Math.max(0, rawLevel - 1));
    let pct = Math.round((completedModules / 30) * 100);
    
    const modLabel = document.getElementById('current-module-label');
    if (modLabel) modLabel.innerHTML = `<i class="fas fa-layer-group mr-2"></i> SECTION 1, MODULE ${displayLevel}`;
    
    const modTitle = document.getElementById('current-module-title');
    if (modTitle) modTitle.innerText = levelTitles[displayLevel - 1] || "Python Syntax";

    const progText = document.getElementById('modules-progress-text');
    if (progText) progText.innerText = `${completedModules} / 30`;

    const progBar = document.getElementById('modules-progress-bar');
    if (progBar) progBar.style.width = `${pct}%`;
}

async function refreshUI() {
    if (!currentUser) return;
    try {
        const res = await fetch(`${API_URL}/user/${currentUser.id}`);
        if (!res.ok) return;
        currentUser = await res.json();
        
        document.body.className = `theme-${currentUser.active_theme} text-zinc-300 font-sans min-h-screen relative overflow-hidden antialiased`;
        
        document.getElementById('xp').innerText = currentUser.xp;
        document.getElementById('shop-xp-view').innerText = currentUser.xp;

        // New dynamic language insertion and lowercase module
        if (document.getElementById('language')) {
            document.getElementById('language').innerText = currentUser.language || 'Python';
        }
        document.getElementById('level').innerText = `Module ${currentUser.level}`;

        document.getElementById('streak').innerText = currentUser.streak;
        
        if (document.getElementById('right-streak')) document.getElementById('right-streak').innerText = currentUser.streak;
        if (document.getElementById('right-xp')) document.getElementById('right-xp').innerText = currentUser.xp;
        
        updateDashboardHeader();
        checkDailyStatus();
        checkWeeklyStatus();
        renderPath(currentUser.level);
    } catch (err) { console.error("Failed to refresh UI:", err); }
}

const AVATAR_OPTIONS = [
    { icon: "fa-user-astronaut", label: "Astronaut" },
    { icon: "fa-user-ninja", label: "Ninja" },
    { icon: "fa-user-secret", label: "Agent" },
    { icon: "fa-robot", label: "Bot" },
    { icon: "fa-ghost", label: "Ghost" },
    { icon: "fa-dragon", label: "Dragon" },
    { icon: "fa-hat-wizard", label: "Wizard" },
    { icon: "fa-cat", label: "Lynx" }
];

async function loadLeaderboard() {
    const container = document.getElementById('leaderboard-container');
    const rankBanner = document.getElementById('leaderboard-user-rank');
    container.innerHTML = '<div class="p-6 text-center text-zinc-500 font-mono"><i class="fas fa-spinner fa-spin mr-2"></i> Querying Database...</div>';
    if (rankBanner) rankBanner.innerHTML = '';

    try {
        const [lbRes, rankRes] = await Promise.all([
            fetch(`${API_URL}/leaderboard`),
            currentUser ? fetch(`${API_URL}/leaderboard/rank/${currentUser.id}`) : Promise.resolve(null)
        ]);
        const users = await lbRes.json();

        if (rankBanner && rankRes && rankRes.ok) {
            const myRank = await rankRes.json();
            const inTop10 = myRank.rank <= 10;
            rankBanner.innerHTML = `
                <div class="hud-frame-accent rounded-2xl p-4 flex items-center justify-between gap-4">
                    <div class="flex items-center gap-3.5">
                        <div class="px-3 py-1.5 rounded-xl bg-theme-950 border border-theme-400/50 font-display font-bold text-theme-400 text-lg">
                            #${myRank.rank}
                        </div>
                        <div class="w-10 h-10 rounded-full bg-[#090b0d] border border-theme-400/50 flex items-center justify-center text-theme-400">
                            <i class="fas ${myRank.avatar || 'fa-user-astronaut'}"></i>
                        </div>
                        <div>
                            <div class="font-display font-bold text-white text-sm sm:text-base uppercase tracking-wide">${myRank.username} <span class="text-theme-400 text-xs font-mono">(YOU)</span></div>
                            <div class="font-mono text-[11px] text-zinc-400">Rank ${myRank.rank} of ${myRank.total_users} &bull; ${inTop10 ? 'Top 10 Leaderboard' : 'Climb into the Top 10!'}</div>
                        </div>
                    </div>
                    <div class="text-right font-mono text-xs sm:text-sm">
                        <span class="text-theme-400 font-bold block">${myRank.xp} XP</span>
                        <span class="text-cyan-400 text-xs">Module ${myRank.level}</span>
                    </div>
                </div>
            `;
        }

        container.innerHTML = '';
        users.forEach((u, idx) => {
            let rankColor = idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-zinc-300' : idx === 2 ? 'text-amber-600' : 'text-zinc-600';
            let userAvatar = u.avatar || 'fa-user-astronaut';
            let isMe = currentUser && u.username === currentUser.username;
            container.innerHTML += `
                <div class="flex items-center justify-between p-4 border-b border-white/10 ${isMe ? 'bg-theme-950/60 border-l-2 border-l-theme-400' : 'hover:bg-white/[0.03]'} transition">
                    <div class="flex items-center gap-4">
                        <span class="font-display font-bold text-xl w-8 text-center ${rankColor}">${idx + 1}</span>
                        <div class="w-10 h-10 rounded-full bg-[#090b0c] flex items-center justify-center text-theme-400 border border-zinc-700">
                            <i class="fas ${userAvatar} text-sm"></i>
                        </div>
                        <span class="font-display font-bold text-white text-lg tracking-wide">${u.username}</span>
                    </div>
                    <div class="text-right font-mono text-sm">
                        <span class="text-theme-400 block font-bold">${u.xp} XP</span>
                        <span class="text-cyan-400 text-xs">Module ${u.level}</span>
                    </div>
                </div>
            `;
        });
    } catch (e) { container.innerHTML = '<div class="p-4 text-red-500">Failed to load payload.</div>'; }
}

async function loadProfile() {
    try {
        const res = await fetch(`${API_URL}/user/${currentUser.id}/stats`);
        const stats = await res.json();
        document.getElementById('profile-username').innerText = stats.username;
        document.getElementById('profile-xp').innerText = stats.xp;
        document.getElementById('profile-streak').innerText = stats.streak;
        document.getElementById('profile-accuracy').innerText = `${stats.avg_accuracy}%`;
        document.getElementById('profile-quizzes').innerText = stats.total_quizzes;
        
        const activeAvatar = stats.avatar || 'fa-user-astronaut';
        const avatarIcon = document.getElementById('profile-avatar-icon');
        if (avatarIcon) {
            avatarIcon.className = `fas ${activeAvatar}`;
        }
        renderAvatarPicker(activeAvatar);
        renderProfileBadges(stats);
    } catch (e) { console.error("Profile load error", e); }
}

function renderAvatarPicker(activeAvatar) {
    const grid = document.getElementById('avatar-picker-grid');
    if (!grid) return;
    grid.innerHTML = AVATAR_OPTIONS.map(opt => {
        const isSelected = opt.icon === activeAvatar;
        return `
            <button onclick="selectAvatar('${opt.icon}')" title="${opt.label}" class="w-10 h-10 rounded-full flex items-center justify-center border transition ${isSelected ? 'bg-theme-950 border-theme-400 text-theme-400 shadow-[0_0_14px_var(--glow-light)] scale-110' : 'bg-[#090b0d] border-theme-500/25 text-theme-400/65 hover:border-theme-400 hover:text-theme-300'}">
                <i class="fas ${opt.icon} text-sm"></i>
            </button>
        `;
    }).join('');
}

async function selectAvatar(avatarClass) {
    if (!currentUser) return;
    try {
        const res = await fetch(`${API_URL}/users/${currentUser.id}/avatar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ avatar: avatarClass })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Could not update avatar.");
        currentUser.avatar = data.avatar;
        const avatarIcon = document.getElementById('profile-avatar-icon');
        if (avatarIcon) avatarIcon.className = `fas ${data.avatar}`;
        renderAvatarPicker(data.avatar);
        playSfx('click');
        showToast('Avatar updated.', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function renderProfileBadges(stats) {
    const grid = document.getElementById('profile-badges-grid');
    const countEl = document.getElementById('profile-badges-count');
    if (!grid) return;

    const badges = [
        {
            name: "First Execution",
            desc: "Clear your first quiz",
            icon: "fa-play",
            unlocked: stats.total_quizzes >= 1,
            progress: `${Math.min(stats.total_quizzes, 1)} / 1 quiz`
        },
        {
            name: "Syntax Explorer",
            desc: "Reach Module 5",
            icon: "fa-compass",
            unlocked: stats.level >= 5,
            progress: `Module ${Math.min(stats.level, 5)} / 5`
        },
        {
            name: "Code Architect",
            desc: "Reach Module 10",
            icon: "fa-crown",
            unlocked: stats.level >= 10,
            progress: `Module ${Math.min(stats.level, 10)} / 10`
        },
        {
            name: "Streak Keeper",
            desc: "Reach a 3-day streak",
            icon: "fa-fire",
            unlocked: stats.streak >= 3,
            progress: `${Math.min(stats.streak, 3)} / 3 days`
        },
        {
            name: "Week Warrior",
            desc: "Reach a 7-day streak",
            icon: "fa-bolt",
            unlocked: stats.streak >= 7,
            progress: `${Math.min(stats.streak, 7)} / 7 days`
        },
        {
            name: "XP Legend",
            desc: "Earn 1,000 total XP",
            icon: "fa-gem",
            unlocked: stats.xp >= 1000,
            progress: `${Math.min(stats.xp, 1000)} / 1000 XP`
        }
    ];

    const unlockedCount = badges.filter(b => b.unlocked).length;
    if (countEl) countEl.innerText = `${unlockedCount} / ${badges.length}`;

    grid.innerHTML = badges.map(b => `
        <div class="rounded-2xl p-4 border flex items-center gap-3.5 transition ${b.unlocked ? 'bg-theme-950/35 border-theme-400/50 shadow-[0_0_16px_var(--glow-light)]' : 'bg-[#090b0d] border-zinc-800/80 opacity-60'}">
            <div class="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 border ${b.unlocked ? 'bg-theme-950 border-theme-400 text-theme-400' : 'bg-zinc-950 border-zinc-800 text-zinc-600'}">
                <i class="fas ${b.icon}"></i>
            </div>
            <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-2">
                    <span class="font-display font-bold text-sm uppercase tracking-wide ${b.unlocked ? 'text-white' : 'text-zinc-400'} truncate">${b.name}</span>
                    ${b.unlocked ? '<span class="text-[9px] px-2 py-0.5 rounded-full bg-theme-400/20 text-theme-400 font-bold uppercase">Unlocked</span>' : ''}
                </div>
                <div class="text-[11px] text-zinc-400 mt-0.5">${b.desc}</div>
                <div class="text-[10px] ${b.unlocked ? 'text-theme-400' : 'text-zinc-500'} mt-1">${b.progress}</div>
            </div>
        </div>
    `).join('');
}

function checkDailyStatus() {
    const card = document.getElementById('daily-mission-card');
    const statusText = document.getElementById('daily-status-text');
    const rightMission = document.getElementById('right-daily-mission');
    
    const isCompletedToday = currentUser.last_daily_completed && new Date(currentUser.last_daily_completed).toDateString() === new Date().toDateString();

    if (isCompletedToday) {
        card.classList.add('opacity-50', 'cursor-not-allowed');
        card.classList.remove('border-theme-500', 'hover:bg-zinc-800', 'group');
        statusText.innerText = "Sync Complete";
        statusText.nextElementSibling.innerText = "Check back tomorrow";
        statusText.nextElementSibling.classList.replace('text-theme-500', 'text-zinc-600');
    } else {
        card.classList.remove('opacity-50', 'cursor-not-allowed');
        card.classList.add('border-theme-500', 'hover:bg-zinc-800', 'group');
        statusText.innerText = "Daily Mission";
        statusText.nextElementSibling.innerText = "[2x XP] Available";
        statusText.nextElementSibling.classList.replace('text-zinc-600', 'text-theme-500');
    }

    if (rightMission) {
        if (isCompletedToday) {
            rightMission.querySelector('.bg-theme-500').style.width = '100%';
            rightMission.querySelector('span').innerText = 'Completed';
            rightMission.classList.add('opacity-50', 'cursor-not-allowed');
            rightMission.classList.remove('hover:border-theme-500', 'group');
        } else {
            rightMission.querySelector('.bg-theme-500').style.width = '0%';
            rightMission.querySelector('span').innerText = 'Complete 1 Module';
            rightMission.classList.remove('opacity-50', 'cursor-not-allowed');
            rightMission.classList.add('hover:border-theme-500', 'group');
        }
    }
}

async function checkWeeklyStatus() {
    if (!currentUser) return;
    const card = document.getElementById('weekly-mission-card');
    const iconBox = document.getElementById('weekly-icon-box');
    const statusText = document.getElementById('weekly-status-text');
    const subText = document.getElementById('weekly-subtext');
    if (!card || !iconBox || !statusText || !subText) return;

    try {
        const res = await fetch(`${API_URL}/weekly/status/${currentUser.id}`);
        if (!res.ok) return;
        weeklyStatusCache = await res.json();
    } catch (e) {
        weeklyStatusCache = { unlocked: (currentUser.level || 1) >= 5, completed_this_week: false };
    }

    if (!weeklyStatusCache.unlocked) {
        card.className = "hud-frame p-6 flex items-center gap-5 opacity-60 cursor-not-allowed transition-all";
        iconBox.className = "w-14 h-14 bg-zinc-950 text-zinc-600 flex items-center justify-center text-2xl border border-zinc-800";
        iconBox.innerHTML = '<i class="fas fa-lock"></i>';
        statusText.className = "block font-display text-xl font-bold text-zinc-400 mb-1 uppercase tracking-wide";
        statusText.innerText = "Weekly Challenge";
        subText.className = "block text-sm text-zinc-600 font-mono uppercase tracking-wider";
        subText.innerText = "Unlocks at Module 5";
    } else if (weeklyStatusCache.completed_this_week) {
        card.className = "hud-frame p-6 flex items-center gap-5 opacity-55 cursor-not-allowed transition-all";
        iconBox.className = "w-14 h-14 bg-theme-900/30 text-theme-400 flex items-center justify-center text-2xl border border-theme-500/30";
        iconBox.innerHTML = '<i class="fas fa-check-double"></i>';
        statusText.className = "block font-display text-xl font-bold text-white mb-1 uppercase tracking-wide";
        statusText.innerText = "Weekly Sync Complete";
        subText.className = "block text-sm text-zinc-500 font-mono uppercase tracking-wider";
        subText.innerText = "Resets next week";
    } else {
        card.className = "hud-frame-accent p-6 flex items-center gap-5 cursor-pointer hover:bg-zinc-900/90 transition-all group";
        iconBox.className = "w-14 h-14 bg-theme-900/40 text-theme-400 flex items-center justify-center text-2xl border border-theme-500/40";
        iconBox.innerHTML = '<i class="fas fa-trophy group-hover:scale-110 transition-transform"></i>';
        statusText.className = "block font-display text-xl font-bold text-white mb-1 uppercase tracking-wide";
        statusText.innerText = "Weekly Challenge";
        subText.className = "block text-sm text-theme-400 font-mono uppercase tracking-wider";
        subText.innerText = "[3x XP • 12 Questions] Available";
    }
}

function renderPath(userLevel) {
    const pathContainer = document.getElementById('learning-path');
    
    pathContainer.className = 'relative w-full max-w-3xl mx-auto flex flex-col py-6 gap-14';
    pathContainer.innerHTML = ''; 

    const isNarrow = window.innerWidth < 640;
    const amplitude = isNarrow ? 34 : 132;
    const baseShift = isNarrow ? -44 : 0;
    
    for (let i = 1; i <= 30; i++) {
        let isCurrent = i === userLevel;
        let isCompleted = i < userLevel;
        let isUnlocked = isCompleted || isCurrent;
        let isBoss = i % 5 === 0;

        let stateClass = isCompleted
            ? 'game-node-cleared'
            : isCurrent
            ? 'game-node-active'
            : 'game-node-locked';

        let shapeClass = isBoss ? 'game-node-boss-ring w-[80px] h-[80px]' : 'w-[72px] h-[72px]';
        let icon = isCompleted
            ? (isBoss ? '<i class="fas fa-crown"></i>' : '<i class="fas fa-check"></i>')
            : isCurrent
            ? '<i class="fas fa-play ml-0.5"></i>'
            : (isBoss ? '<i class="fas fa-trophy opacity-45"></i>' : '<i class="fas fa-lock"></i>');

        let offsetAmount = baseShift + Math.sin((i - 1) * 0.78) * amplitude;
        let placeRight = isNarrow ? true : offsetAmount >= -8;
        let labelSideClass = isNarrow
            ? "left-full ml-4 text-left w-44"
            : placeRight
            ? "left-full ml-6 text-left w-56"
            : "right-full mr-6 text-right w-56";
        let paddedIdx = i < 10 ? `0${i}` : `${i}`;

        const playBanner = isCurrent
            ? `<div class="absolute -top-9 left-1/2 animate-float-badge z-20 pointer-events-none whitespace-nowrap">
                   <span class="px-3 py-1 rounded-full bg-white text-[#06090a] font-display font-bold text-[10px] tracking-widest uppercase shadow-[0_0_16px_var(--glow-heavy)]">PLAY</span>
               </div>`
            : '';

        const moduleBadgeColor = isCurrent
            ? 'bg-white text-[#06090a]'
            : isCompleted
            ? 'bg-theme-950 text-theme-400 border border-theme-400/60'
            : 'bg-[#090b0d] text-zinc-600 border border-zinc-800';

        const metaBadge = isBoss
            ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-wider ${isUnlocked ? 'bg-amber-500/15 text-amber-300 border border-amber-400/40' : 'bg-zinc-900 text-zinc-600 border border-zinc-800'}"><i class="fas fa-star text-[8px]"></i> Module ${paddedIdx}</span>`
            : `<span class="text-[10px] font-mono uppercase tracking-widest ${isCurrent ? 'text-theme-400' : 'text-zinc-500'}">Module ${paddedIdx}</span>`;

        const quickGuideBtn = isUnlocked
            ? `<button onclick="event.stopPropagation(); openGuidebook(${i})" title="Read Module ${i} Guidebook" class="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 hover:bg-theme-950 border border-white/10 hover:border-theme-400/60 text-[10px] font-mono uppercase tracking-wider text-zinc-300 hover:text-theme-400 transition"><i class="fas fa-book-open text-[9px]"></i> Guide</button>`
            : '';

        pathContainer.innerHTML += `
            <div class="relative z-10 flex w-full justify-center">
                <div class="relative flex items-center justify-center" style="transform: translateX(${offsetAmount.toFixed(1)}px)">
                    ${playBanner}
                    <div data-node-level="${i}" onclick="${isUnlocked ? `openLesson(${i})` : ''}" class="path-node-box game-node ${shapeClass} ${stateClass} relative z-10 flex-shrink-0 flex items-center justify-center">
                        <div class="text-2xl">${icon}</div>
                        <span class="absolute -bottom-2.5 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${moduleBadgeColor}">${paddedIdx}</span>
                    </div>
                    <div class="absolute top-1/2 -translate-y-1/2 ${labelSideClass}">
                        <div ${isUnlocked ? `onclick="openLesson(${i})"` : ''} class="stage-placard px-4 py-3 ${isUnlocked ? 'stage-placard-unlocked cursor-pointer' : 'opacity-50'}">
                            <div class="flex items-center ${placeRight ? 'justify-between' : 'justify-between flex-row-reverse'} gap-2 mb-1">
                                ${metaBadge}
                                ${isCompleted ? '<i class="fas fa-check-circle text-theme-400 text-xs"></i>' : isCurrent ? '<span class="w-2 h-2 rounded-full bg-theme-400 animate-pulse"></span>' : ''}
                            </div>
                            <div class="font-display text-sm sm:text-base font-bold uppercase tracking-wide leading-snug ${isUnlocked ? 'text-white' : 'text-zinc-500'}">${levelTitles[i-1]}</div>
                            ${quickGuideBtn}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

window.addEventListener('resize', () => {
    if (currentUser) renderPath(currentUser.level);
});

function openGuidebook(targetLevel = null) { 
    if (!currentUser) return;
    let maxUnlocked = parseInt(currentUser.level) || 1;
    if (maxUnlocked > 30) maxUnlocked = 30;

    let selected = parseInt(targetLevel) || maxUnlocked;
    if (selected < 1 || selected > maxUnlocked) selected = maxUnlocked;

    const selectEl = document.getElementById('guidebook-module-select');
    if (selectEl) {
        selectEl.innerHTML = '';
        for (let lvl = 1; lvl <= maxUnlocked; lvl++) {
            const opt = document.createElement('option');
            opt.value = lvl;
            opt.innerText = `Module ${lvl}: ${levelTitles[lvl - 1] || 'Syntax'}`;
            selectEl.appendChild(opt);
        }
        selectEl.value = String(selected);
    }

    renderGuidebookModule(selected);
    document.getElementById('guidebook-modal').classList.remove('hidden'); 
}

function renderGuidebookModule(levelVal) {
    let displayLevel = parseInt(levelVal) || 1;
    if (displayLevel < 1) displayLevel = 1;
    if (displayLevel > 30) displayLevel = 30;

    const title = levelTitles[displayLevel - 1] || "Module";
    const content = guidebookData[displayLevel - 1] || "<p>Data not found.</p>";

    const contentDiv = document.getElementById('guidebook-content');
    if (contentDiv) {
        contentDiv.innerHTML = `
            <p class="mb-4">Reviewing <strong class="text-theme-400">Module ${displayLevel}: ${title}</strong>. Study the syntax rules below before executing the quiz.</p>
            <div class="bg-[#090b0d] p-4 border border-zinc-800 leading-relaxed">
                <h3 class="text-white font-display font-bold mb-3 uppercase tracking-wider text-xs"><i class="fas fa-terminal text-theme-400 mr-2"></i> Reference Guide</h3>
                ${content}
            </div>
        `;
    }
}
function closeGuidebook() { document.getElementById('guidebook-modal').classList.add('hidden'); }

function renderShopItems() {
    const container = document.getElementById('shop-items-container');
    container.innerHTML = '';
    const unlocked = currentUser.unlocked_themes ? currentUser.unlocked_themes.split(',') : ['emerald'];
    
    Object.keys(THEMES).forEach(key => {
        const theme = THEMES[key];
        const isUnlocked = unlocked.includes(key);
        const isActive = currentUser.active_theme === key;
        
        let btnHTML = isActive 
            ? `<button disabled class="px-5 py-2 bg-theme-400 text-zinc-950 font-display font-bold uppercase text-xs tracking-widest">Equipped</button>`
            : isUnlocked 
            ? `<button onclick="buyTheme('${key}')" class="px-5 py-2 border border-theme-400 text-theme-400 hover:bg-theme-950 font-display font-bold transition uppercase text-xs tracking-widest">Equip</button>`
            : `<button onclick="buyTheme('${key}')" class="px-5 py-2 ${currentUser.xp >= theme.cost ? 'bg-zinc-800 text-white hover:bg-theme-400 hover:text-zinc-950' : 'bg-zinc-900 text-zinc-600 cursor-not-allowed'} font-display font-bold transition uppercase text-xs tracking-widest">Unlock (Req: ${theme.cost} XP)</button>`;

        container.innerHTML += `
            <div class="hud-frame flex justify-between items-center p-5 hover:border-theme-500/60 transition">
                <div class="flex items-center gap-4">
                    <div class="w-10 h-10 flex items-center justify-center bg-[#090b0c] border border-zinc-700"><i class="fas ${theme.icon} text-${key === 'emerald' ? 'emerald' : key === 'amber' ? 'amber' : key === 'cyan' ? 'cyan' : 'fuchsia'}-400 text-lg"></i></div>
                    <span class="font-display text-white font-bold uppercase tracking-wide">${theme.name}</span>
                </div>
                ${btnHTML}
            </div>
        `;
    });
}

async function buyTheme(themeName) {
    try {
        const res = await fetch(`${API_URL}/users/${currentUser.id}/theme`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ theme_name: themeName }) });
        if (!res.ok) throw new Error((await res.json()).detail);
        await refreshUI();
        renderShopItems();
        showToast(`${THEMES[themeName]?.name || themeName} active.`, 'success');
    } catch (err) { showToast(err.message, 'error'); }
}

async function startPractice() {
    isDailyQuiz = false; isPracticeQuiz = true; isWeeklyQuiz = false;
    try {
        const res = await fetch(`${API_URL}/practice/questions/${currentUser.id}`);
        if (!res.ok) throw new Error("Could not fetch practice buffer.");
        currentQuestions = await res.json();
        setupQuizScreen("PRACTICE_MODE.py");
    } catch (err) { showToast(err.message, 'error'); }
}

async function openDaily() {
    if (currentUser.last_daily_completed && new Date(currentUser.last_daily_completed).toDateString() === new Date().toDateString()) {
        return showToast("Daily Mission already synced today.", "info");
    }
    isDailyQuiz = true; isPracticeQuiz = false; isWeeklyQuiz = false;
    try {
        const res = await fetch(`${API_URL}/daily/questions`);
        currentQuestions = await res.json();
        setupQuizScreen("CRON_JOB_DAILY.py");
    } catch (err) { showToast("Error fetching daily mission.", 'error'); }
}

async function openWeekly() {
    if (!currentUser) return;
    if ((currentUser.level || 1) < 5) {
        return showToast("Weekly Challenge unlocks at Module 5.", "warning");
    }
    if (weeklyStatusCache && weeklyStatusCache.completed_this_week) {
        return showToast("Weekly Challenge already cleared this week.", "info");
    }
    isDailyQuiz = false; isPracticeQuiz = false; isWeeklyQuiz = true;
    try {
        const res = await fetch(`${API_URL}/weekly/questions/${currentUser.id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Could not load Weekly Challenge.");
        currentQuestions = data;
        setupQuizScreen("WEEKLY_CHALLENGE.py");
    } catch (err) { showToast(err.message, 'error'); }
}

async function openLesson(clickedLevel) {
    playSfx('click');
    activeQuizLevel = clickedLevel;
    isDailyQuiz = false; isPracticeQuiz = false; isWeeklyQuiz = false;
    try {
        const res = await fetch(`${API_URL}/levels/${clickedLevel}/questions`);
        currentQuestions = await res.json();
        setupQuizScreen(`module_${activeQuizLevel}_execution.py`);
    } catch (err) { showToast("Database fetch error.", 'error'); }
}

function updateStreakUI() {
    const el = document.getElementById('quiz-streak-display');
    if (el) el.innerText = quizStreak;
}

function setupQuizScreen(title) {
    document.getElementById('quiz-screen').classList.remove('hidden');
    document.getElementById('quiz-screen').classList.add('flex');
    document.getElementById('quiz-level-title').innerText = title;
    
    currentQIndex = 0;
    originalQuestions = [...currentQuestions];
    originalQuestionsCount = currentQuestions.length;
    firstAttemptScore = 0;
    quizStreak = 0; 
    isWaitingForNext = false;
    
    questionAttemptTelemetry = {};
    originalQuestions.forEach(q => {
        questionAttemptTelemetry[q.id || `${q.prompt_before}|${q.prompt_after}`] = {
            id: q.id,
            prompt_before: q.prompt_before,
            prompt_after: q.prompt_after,
            correct_answer: q.answer,
            failed_first: false,
            failed_second: false
        };
    });

    document.getElementById('review-answers-container').classList.add('hidden');
    const thresholdBadge = document.getElementById('quiz-threshold-badge');
    if (thresholdBadge) {
        const isModuleRun = !isDailyQuiz && !isPracticeQuiz && !isWeeklyQuiz;
        thresholdBadge.classList.toggle('hidden', !isModuleRun);
    }
    
    updateStreakUI();
    renderQuestion();
}

function renderQuestion() {
    if (!currentQuestions.length) return;
    const q = currentQuestions[currentQIndex];
    document.getElementById('quiz-progress').innerText = `${currentQIndex + 1}/${currentQuestions.length}`;
    const progressFill = document.getElementById('quiz-progress-bar');
    if (progressFill) {
        const pct = Math.round(((currentQIndex + 1) / currentQuestions.length) * 100);
        progressFill.style.width = `${pct}%`;
    }
    
    const fullBefore = q.prompt_before || "";
    const taskDescEl = document.getElementById('quiz-task-description');
    const promptBeforeEl = document.getElementById('prompt-before');
    const promptAfterEl = document.getElementById('prompt-after');
    
    if (fullBefore.includes(': ')) {
        const parts = fullBefore.split(': ');
        taskDescEl.innerText = parts[0] + ":";
        promptBeforeEl.innerText = parts.slice(1).join(': ');
    } else {
        taskDescEl.innerText = "Fill in the missing syntax:";
        promptBeforeEl.innerText = fullBefore;
    }

    promptAfterEl.innerText = q.prompt_after || "";

    hintUsedForQuestion = false;
    const hintBox = document.getElementById('quiz-hint-box');
    const hintBtn = document.getElementById('quiz-hint-btn');
    if (hintBox) hintBox.classList.add('hidden');
    if (hintBtn) {
        hintBtn.disabled = false;
        hintBtn.className = "flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-400/40 text-amber-300 hover:bg-amber-500/20 font-mono text-[11px] font-bold uppercase tracking-wider transition";
        hintBtn.innerHTML = '<i class="fas fa-lightbulb"></i> HINT';
    }

    const input = document.getElementById('answer-input');
    const quizBody = document.getElementById('quiz-card-body');
    const dock = document.getElementById('quiz-action-dock');
    const dockDefault = document.getElementById('quiz-dock-default');
    const dockFeedback = document.getElementById('quiz-dock-feedback');
    if (quizBody) quizBody.classList.remove('animate-quiz-shake');
    if (dock) dock.className = "border-t border-white/10 bg-[#0b0f12] px-6 sm:px-10 py-5 transition-colors duration-200";
    if (dockDefault) dockDefault.classList.remove('hidden');
    if (dockFeedback) {
        dockFeedback.classList.add('hidden');
        dockFeedback.classList.remove('flex');
    }
    
    if (input) { 
        input.value = ''; 
        input.disabled = false;
        input.className = "w-full p-3 font-mono text-theme-300 outline-none bg-transparent placeholder-zinc-700 text-base";
        input.focus(); 
    }
    
    isWaitingForNext = false;
}

function revealQuizHint() {
    if (hintUsedForQuestion || isWaitingForNext || !currentQuestions.length) return;
    const q = currentQuestions[currentQIndex];
    const ans = (q.answer || '').trim();
    const hintBox = document.getElementById('quiz-hint-box');
    const hintText = document.getElementById('quiz-hint-text');
    const hintBtn = document.getElementById('quiz-hint-btn');
    if (!hintBox || !hintText) return;

    let patternClue = '';
    if (ans.length <= 2) {
        patternClue = `${ans.length} character${ans.length === 1 ? '' : 's'} (symbol / short token)`;
    } else {
        const masked = ans[0] + ' ' + Array(Math.min(ans.length - 1, 8)).fill('_').join(' ') + (ans.length > 9 ? ' …' : '');
        patternClue = `Starts with <strong class="text-white">${ans[0]}</strong> &rarr; <code class="text-amber-300 font-bold">${masked}</code> (${ans.length} chars)`;
    }

    hintText.innerHTML = `<div>${patternClue}</div>`;
    hintBox.classList.remove('hidden');

    hintUsedForQuestion = true;
    if (hintBtn) {
        hintBtn.disabled = true;
        hintBtn.className = "flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-500 cursor-not-allowed font-mono text-[11px] font-bold uppercase tracking-wider";
        hintBtn.innerHTML = '<i class="fas fa-check"></i> HINT SHOWN';
    }
    playSfx('hint');
}

function handleNextQuestion() {
    const input = document.getElementById('answer-input');
    const quizBody = document.getElementById('quiz-card-body');
    const dock = document.getElementById('quiz-action-dock');
    const dockDefault = document.getElementById('quiz-dock-default');
    const dockFeedback = document.getElementById('quiz-dock-feedback');
    const dockIcon = document.getElementById('quiz-dock-icon');
    const dockTitle = document.getElementById('quiz-dock-title');
    const dockSub = document.getElementById('quiz-dock-sub');
    const continueBtn = document.getElementById('quiz-continue-btn');
    const q = currentQuestions[currentQIndex];
    
    if (!isWaitingForNext) {
        const ans = input ? input.value.trim() : '';
        if (!ans) return showToast("Syntax Error: Empty input.", "warning");
        
        const isCorrect = ans.toLowerCase() === (q.answer || '').trim().toLowerCase();
        const qKey = q.id || `${q.prompt_before}|${q.prompt_after}`;
        const tracker = questionAttemptTelemetry[qKey];
        
        if (q.wasCorrect === undefined) {
            q.wasCorrect = isCorrect;
            q.userAnswer = ans;
        }

        if (dockDefault) dockDefault.classList.add('hidden');
        if (dockFeedback) {
            dockFeedback.classList.remove('hidden');
            dockFeedback.classList.add('flex');
        }
        
        if (isCorrect) {
            quizStreak++;
            if (!q.retried) firstAttemptScore++;
            playSfx('correct');

            const praises = ["Nicely done!", "Great job!", "Spot on!", "Clean syntax!", "Awesome!"];
            const titleText = quizStreak >= 5
                ? `${quizStreak} in a row!`
                : quizStreak >= 3
                ? `${quizStreak}x Streak!`
                : praises[(currentQIndex + quizStreak) % praises.length];
            const xpReward = isWeeklyQuiz ? 30 : isDailyQuiz ? 20 : 10;

            if (dock) dock.className = "border-t-2 border-emerald-400 bg-[#0b2019] px-6 sm:px-10 py-5 transition-colors duration-200";
            if (dockIcon) {
                dockIcon.className = "w-11 h-11 rounded-full bg-emerald-500/20 border-2 border-emerald-400 text-emerald-300 flex items-center justify-center flex-shrink-0 text-lg";
                dockIcon.innerHTML = '<i class="fas fa-check"></i>';
            }
            if (dockTitle) {
                dockTitle.className = "font-display text-lg sm:text-xl font-bold text-emerald-300 tracking-wide leading-tight";
                dockTitle.innerText = titleText;
            }
            if (dockSub) {
                dockSub.className = "font-mono text-xs text-emerald-200/80 mt-0.5 break-words";
                dockSub.innerText = quizStreak > 1
                    ? `+${xpReward} XP earned • ${quizStreak} in a row`
                    : `+${xpReward} XP earned`;
            }
            if (continueBtn) {
                continueBtn.className = "duo-btn duo-btn-emerald font-display font-bold text-sm tracking-widest uppercase px-8 py-3.5 flex-shrink-0";
                continueBtn.innerText = "CONTINUE";
            }
            if (input) input.className = "w-full p-3 font-mono text-emerald-300 outline-none bg-transparent text-base";
        } else {
            playSfx('wrong');
            if (quizBody) {
                quizBody.classList.remove('animate-quiz-shake');
                void quizBody.offsetWidth;
                quizBody.classList.add('animate-quiz-shake');
            }

            const wasRetried = Boolean(q.retried);
            if (!wasRetried) {
                if (tracker) tracker.failed_first = true;
                currentQuestions.push({...q, retried: true});
            } else {
                if (tracker) tracker.failed_second = true;
            }

            if (dock) dock.className = "border-t-2 border-rose-500 bg-[#230c13] px-6 sm:px-10 py-5 transition-colors duration-200";
            if (dockIcon) {
                dockIcon.className = "w-11 h-11 rounded-full bg-rose-500/20 border-2 border-rose-400 text-rose-300 flex items-center justify-center flex-shrink-0 text-lg";
                dockIcon.innerHTML = '<i class="fas fa-times"></i>';
            }
            if (dockTitle) {
                dockTitle.className = "font-display text-lg sm:text-xl font-bold text-rose-300 tracking-wide leading-tight";
                dockTitle.innerText = wasRetried ? "Not quite!" : "Incorrect — queued for retry";
            }
            if (dockSub) {
                dockSub.className = "font-mono text-xs text-rose-200/85 mt-0.5 break-words";
                dockSub.innerText = wasRetried
                    ? "Streak reset • Review the solution at the end"
                    : "Added to back of queue — you'll see this one again";
            }
            if (continueBtn) {
                continueBtn.className = "duo-btn duo-btn-rose font-display font-bold text-sm tracking-widest uppercase px-8 py-3.5 flex-shrink-0";
                continueBtn.innerText = "GOT IT";
            }
            if (input) input.className = "w-full p-3 font-mono text-rose-300 outline-none bg-transparent text-base";
            
            quizStreak = 0;
        }
        
        updateStreakUI();
        input.disabled = true;
        isWaitingForNext = true;
    } else {
        if (currentQIndex + 1 < currentQuestions.length) {
            currentQIndex++;
            renderQuestion();
        } else {
            submitQuizResults();
        }
    }
}

function retryCurrentLesson() {
    document.getElementById('results-screen').classList.add('hidden');
    document.getElementById('results-screen').classList.remove('flex');
    openLesson(activeQuizLevel);
}

async function submitQuizResults() {
    try {
        const questionLogs = Object.values(questionAttemptTelemetry).map(item => {
            let status = "first_try";
            if (item.failed_first && item.failed_second) {
                status = "failed_both";
            } else if (item.failed_first) {
                status = "retry_pass";
            }
            return {
                id: item.id || null,
                prompt_before: item.prompt_before,
                prompt_after: item.prompt_after,
                correct_answer: item.correct_answer,
                status: status
            };
        });

        const payload = { 
            user_id: currentUser.id, 
            level: activeQuizLevel, 
            score: firstAttemptScore, 
            total_questions: originalQuestionsCount, 
            is_daily: isDailyQuiz, 
            is_practice: isPracticeQuiz,
            is_weekly: isWeeklyQuiz,
            final_streak: quizStreak,
            question_logs: questionLogs
        };
        const res = await fetch(`${API_URL}/levels/submit-quiz`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Submission failed.");

        if (currentUser) {
            currentUser.xp = data.new_total_xp;
            currentUser.level = data.new_level;
            currentUser.streak = data.new_streak;
            const xpEl = document.getElementById('xp');
            const lvlEl = document.getElementById('level');
            const streakEl = document.getElementById('streak');
            if (xpEl) xpEl.innerText = data.new_total_xp;
            if (lvlEl) lvlEl.innerText = `Module ${data.new_level}`;
            if (streakEl) streakEl.innerText = data.new_streak;
        }
        
        document.getElementById('stat-score').innerText = `${firstAttemptScore} / ${originalQuestionsCount}`;
        document.getElementById('stat-accuracy').innerText = `${data.accuracy}%`;
        document.getElementById('stat-xp').innerText = `+${data.xp_gained}`;

        const isSpecialMode = isWeeklyQuiz || isDailyQuiz || isPracticeQuiz;
        const passedModule = isSpecialMode || data.accuracy >= 70.0;

        const resultsCard = document.getElementById('results-card');
        const heroIcon = document.getElementById('results-hero-icon');
        const resTitle = document.getElementById('results-title');
        const resSub = document.getElementById('results-subtitle');
        const accBox = document.getElementById('stat-accuracy-box');
        const accVal = document.getElementById('stat-accuracy');
        const retryBtn = document.getElementById('results-retry-btn');
        const exitBtn = document.getElementById('results-exit-btn');

        if (passedModule) {
            if (resultsCard) resultsCard.className = "w-full max-w-xl bg-[#0b1312]/95 border border-emerald-400/70 shadow-[0_0_40px_rgba(52,211,153,0.2)] rounded-3xl p-7 sm:p-10 text-center relative my-auto backdrop-blur-md";
            if (heroIcon) {
                heroIcon.className = "w-20 h-20 rounded-full bg-emerald-500/15 border-2 border-emerald-400 text-emerald-300 flex items-center justify-center text-3xl mx-auto mb-5 shadow-[0_0_24px_rgba(52,211,153,0.4)]";
                heroIcon.innerHTML = isWeeklyQuiz ? '<i class="fas fa-trophy"></i>' : isDailyQuiz ? '<i class="fas fa-bolt"></i>' : '<i class="fas fa-check"></i>';
            }
            if (resTitle) resTitle.innerText = isWeeklyQuiz ? "WEEKLY CHALLENGE COMPLETE!" : isDailyQuiz ? "DAILY MISSION COMPLETE!" : isPracticeQuiz ? "PRACTICE COMPLETE!" : "MODULE COMPLETE!";
            if (resSub) resSub.innerText = data.leveled_up ? `Great work! Module ${data.new_level} is now unlocked.` : "Progress synchronized.";
            if (accBox) accBox.className = "bg-[#090b0d] rounded-2xl p-4 border border-emerald-500/40";
            if (accVal) accVal.className = "font-display font-bold text-emerald-400 text-xl";
            if (retryBtn) retryBtn.classList.add('hidden');
            if (exitBtn) {
                exitBtn.className = "flex-1 duo-btn duo-btn-emerald font-display font-bold py-4 tracking-widest uppercase text-sm";
                exitBtn.innerText = "CONTINUE";
            }
        } else {
            if (resultsCard) resultsCard.className = "w-full max-w-xl bg-[#160b0f]/95 border border-rose-500/70 shadow-[0_0_40px_rgba(244,63,94,0.2)] rounded-3xl p-7 sm:p-10 text-center relative my-auto backdrop-blur-md";
            if (heroIcon) {
                heroIcon.className = "w-20 h-20 rounded-full bg-rose-500/15 border-2 border-rose-400 text-rose-300 flex items-center justify-center text-3xl mx-auto mb-5 shadow-[0_0_24px_rgba(244,63,94,0.35)]";
                heroIcon.innerHTML = '<i class="fas fa-redo-alt"></i>';
            }
            if (resTitle) resTitle.innerText = "ALMOST THERE!";
            if (resSub) resSub.innerText = "Give it another try!";
            if (accBox) accBox.className = "bg-[#090b0d] rounded-2xl p-4 border border-rose-500/40";
            if (accVal) accVal.className = "font-display font-bold text-rose-400 text-xl";
            if (retryBtn) retryBtn.classList.remove('hidden');
            if (exitBtn) {
                exitBtn.className = "flex-1 bg-zinc-900 border border-zinc-700 rounded-2xl text-zinc-200 hover:bg-zinc-800 font-display font-bold py-4 tracking-widest uppercase text-sm transition";
                exitBtn.innerText = "BACK TO MODULES";
            }
        }
        
        const reviewContainer = document.getElementById('review-answers-container');
        if (reviewContainer) {
            reviewContainer.innerHTML = '';
            originalQuestions.forEach((q, idx) => {
                const isGreen = q.wasCorrect;
                
                const boxBg = isGreen ? "bg-emerald-950/20" : "bg-red-950/20";
                const boxBorder = isGreen ? "border-emerald-500/30" : "border-red-500/30";
                const labelColor = isGreen ? "text-emerald-500" : "text-red-500";
                const icon = isGreen ? "✅" : "❌";
                
                const userAnswerDisplay = q.userAnswer === "" ? "*(empty)*" : q.userAnswer;
                const userColor = isGreen ? "text-emerald-400" : "text-red-400";

                reviewContainer.innerHTML += `
                    <div class="${boxBg} p-4 rounded-xl border ${boxBorder} mb-3 text-left shadow-sm">
                        <div class="${labelColor} text-xs font-mono mb-2 font-bold">${icon} QUESTION ${idx+1}</div>
                        
                        <div class="bg-zinc-950 p-3 rounded-lg border border-zinc-800 text-zinc-300 font-mono text-sm leading-relaxed mb-4">
                            ${q.prompt_before} <span class="text-theme-400 border-b-2 border-theme-400 font-bold px-2">______</span> ${q.prompt_after}
                        </div>
                        
                        <div class="flex flex-col sm:flex-row gap-3">
                            <div class="flex-1 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/60 flex flex-col justify-center">
                                <span class="block text-[10px] text-zinc-500 uppercase font-bold tracking-widest mb-1">Your Answer</span>
                                <span class="font-mono text-sm font-bold ${userColor}">${userAnswerDisplay}</span>
                            </div>
                            <div class="flex-1 bg-emerald-950/20 p-3 rounded-lg border border-emerald-900/30 flex flex-col justify-center">
                                <span class="block text-[10px] text-emerald-600 uppercase font-bold tracking-widest mb-1">Correct Answer</span>
                                <span class="font-mono text-sm font-bold text-emerald-400">${q.answer}</span>
                            </div>
                        </div>
                    </div>
                `;
            });
        }

        if (passedModule) {
            playSfx('levelup');
            confetti({
                particleCount: 140,
                spread: 80,
                origin: { y: 0.6 }
            });
        } else {
            playSfx('wrong');
        }

        document.getElementById('quiz-screen').classList.remove('flex');
        document.getElementById('quiz-screen').classList.add('hidden');
        document.getElementById('results-screen').classList.remove('hidden');
        document.getElementById('results-screen').classList.add('flex');
    } catch (err) { showToast(err.message || "Submission failed.", "error"); }
}

function toggleReviewAnswers() {
    const container = document.getElementById('review-answers-container');
    if (container.classList.contains('hidden')) {
        container.classList.remove('hidden');
    } else {
        container.classList.add('hidden');
    }
}

function exitQuiz() {
    document.getElementById('quiz-screen').classList.add('hidden');
    document.getElementById('quiz-screen').classList.remove('flex');
    document.getElementById('results-screen').classList.add('hidden');
    document.getElementById('results-screen').classList.remove('flex');
    refreshUI();
}

async function loadSwotAnalysis() {
    const container = document.getElementById('swot-content-container');
    const select = document.getElementById('swot-module-select');
    container.innerHTML = '<div class="p-6 text-center text-zinc-500 font-mono"><i class="fas fa-spinner fa-spin mr-2"></i> Analyzing Performance Metrics...</div>';
    
    try {
        const res = await fetch(`${API_URL}/user/${currentUser.id}/swot`);
        if (!res.ok) throw new Error("Could not load SWOT telemetry.");
        swotDataCache = await res.json();
        
        select.innerHTML = '';
        if (!swotDataCache.completed_levels.length) {
            container.innerHTML = `
                <div class="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center text-zinc-500 font-mono">
                    <i class="fas fa-info-circle text-2xl text-purple-400 mb-3 block"></i>
                    No completed modules logged yet. Clear at least one module quiz to generate a SWOT analysis.
                </div>
            `;
            return;
        }

        swotDataCache.completed_levels.forEach(lvl => {
            const opt = document.createElement('option');
            opt.value = lvl;
            opt.innerText = `Module ${lvl}: ${levelTitles[lvl - 1] || 'Syntax'}`;
            select.appendChild(opt);
        });

        renderSelectedSwotModule();
    } catch (e) {
        container.innerHTML = `<div class="p-4 text-red-500 font-mono text-center">Failed to fetch analysis: ${e.message}</div>`;
    }
}

function renderSelectedSwotModule() {
    const select = document.getElementById('swot-module-select');
    const lvl = parseInt(select.value);
    const container = document.getElementById('swot-content-container');
    
    if (!swotDataCache || !swotDataCache.analysis[lvl]) return;
    const analysis = swotDataCache.analysis[lvl];

    const sCount = analysis.strengths.length;
    const wCount = analysis.weaknesses.length;
    const oCount = analysis.opportunities.length;
    const totalQuestions = sCount + wCount + oCount;

    // SVG Donut/Pie Chart calculation (Strengths, Weaknesses, Opportunities)
    const radius = 58;
    const circumference = 2 * Math.PI * radius; // ~364.42
    
    const sPct = totalQuestions > 0 ? (sCount / totalQuestions) : 0;
    const wPct = totalQuestions > 0 ? (wCount / totalQuestions) : 0;
    const oPct = totalQuestions > 0 ? (oCount / totalQuestions) : 0;

    const sOffset = 0;
    const wOffset = -(sPct * circumference);
    const oOffset = -((sPct + wPct) * circumference);

    // Threat styling configurations
    const threatLevel = analysis.threat_level || (analysis.threats && analysis.threats.length > 0 ? "MODERATE" : "NONE");
    const threatStyles = {
        NONE: { 
            badge: "bg-emerald-950 text-emerald-400 border-emerald-500/40", 
            icon: "fa-shield-check text-emerald-400",
            pillText: "NO THREAT"
        },
        LOW: { 
            badge: "bg-amber-950 text-amber-400 border-amber-500/40", 
            icon: "fa-shield-exclamation text-amber-400",
            pillText: "LOW THREAT"
        },
        MODERATE: { 
            badge: "bg-orange-950 text-orange-400 border-orange-500/40", 
            icon: "fa-exclamation-triangle text-orange-400",
            pillText: "MODERATE THREAT"
        },
        CRITICAL: { 
            badge: "bg-red-950 text-red-400 border-red-500/50", 
            icon: "fa-radiation text-red-400",
            pillText: "CRITICAL THREAT"
        }
    }[threatLevel] || { 
        badge: "bg-zinc-900 text-zinc-400 border-zinc-700", 
        icon: "fa-shield text-zinc-400",
        pillText: "NONE"
    };

    const renderCardItems = (items, accentColor, glowBorder) => {
        if (!items.length) return `<div class="p-6 text-center text-zinc-600 font-mono text-sm italic">None recorded.</div>`;
        return items.map(q => `
            <div class="bg-zinc-950 p-3.5 rounded-xl border border-zinc-800/90 text-sm font-mono mb-2.5 text-zinc-200 leading-relaxed shadow-inner">
                ${q.prompt_before} <span class="${accentColor} font-bold text-sm px-2 py-0.5 rounded bg-zinc-900 border ${glowBorder} underline underline-offset-4 tracking-wide">${q.answer}</span> ${q.prompt_after}
            </div>
        `).join('');
    };

    container.innerHTML = `
        <!-- SWOT Pie / Donut Chart & Overview -->
        <div class="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-around gap-8 shadow-glow">
            <div class="relative flex items-center justify-center flex-shrink-0">
                <svg class="w-44 h-44 -rotate-90 transform" viewBox="0 0 140 140">
                    <circle cx="70" cy="70" r="${radius}" stroke="#18181b" stroke-width="16" fill="transparent" />
                    <!-- Strengths (Emerald) -->
                    <circle cx="70" cy="70" r="${radius}" stroke="#10b981" stroke-width="16" fill="transparent"
                        stroke-dasharray="${circumference}" stroke-dashoffset="${sOffset}"
                        style="stroke-dasharray: ${sPct * circumference} ${circumference}; transition: all 0.6s ease;" />
                    <!-- Weaknesses (Red) -->
                    <circle cx="70" cy="70" r="${radius}" stroke="#ef4444" stroke-width="16" fill="transparent"
                        stroke-dasharray="${circumference}" stroke-dashoffset="${wOffset}"
                        style="stroke-dasharray: ${wPct * circumference} ${circumference}; transition: all 0.6s ease;" />
                    <!-- Opportunities (Amber) -->
                    <circle cx="70" cy="70" r="${radius}" stroke="#f59e0b" stroke-width="16" fill="transparent"
                        stroke-dasharray="${circumference}" stroke-dashoffset="${oOffset}"
                        style="stroke-dasharray: ${oPct * circumference} ${circumference}; transition: all 0.6s ease;" />
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span class="text-3xl font-black text-white font-mono leading-none">${totalQuestions}</span>
                    <span class="text-[11px] font-mono text-zinc-500 uppercase tracking-widest mt-1">Questions</span>
                </div>
            </div>

            <!-- Legend Grid (2x2 layout) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full md:w-auto font-mono">
                <div class="bg-zinc-950 px-4 py-3 rounded-xl border border-emerald-500/30 flex items-center justify-between gap-6 min-w-[200px]">
                    <div class="flex items-center gap-2.5 text-emerald-400 font-bold text-sm whitespace-nowrap">
                        <span class="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] flex-shrink-0"></span> Strengths
                    </div>
                    <span class="font-black text-white text-lg">${sCount}</span>
                </div>
                
                <div class="bg-zinc-950 px-4 py-3 rounded-xl border border-red-500/30 flex items-center justify-between gap-6 min-w-[200px]">
                    <div class="flex items-center gap-2.5 text-red-400 font-bold text-sm whitespace-nowrap">
                        <span class="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444] flex-shrink-0"></span> Weaknesses
                    </div>
                    <span class="font-black text-white text-lg">${wCount}</span>
                </div>

                <div class="bg-zinc-950 px-4 py-3 rounded-xl border border-amber-500/30 flex items-center justify-between gap-6 min-w-[200px]">
                    <div class="flex items-center gap-2.5 text-amber-400 font-bold text-sm whitespace-nowrap">
                        <span class="w-3 h-3 rounded-full bg-amber-500 shadow-[0_0_8px_#f59e0b] flex-shrink-0"></span> Opportunities
                    </div>
                    <span class="font-black text-white text-lg">${oCount}</span>
                </div>

                <!-- Threats in Purple, condition value in White, Purple Outline -->
                <div class="bg-zinc-950 px-4 py-3 rounded-xl border border-purple-500/40 shadow-[0_0_10px_rgba(168,85,247,0.15)] flex items-center justify-between gap-6 min-w-[200px]">
                    <div class="flex items-center gap-2.5 text-purple-400 font-bold text-sm whitespace-nowrap">
                        <span class="w-3 h-3 rounded-full bg-purple-500 shadow-[0_0_8px_#a855f7] flex-shrink-0"></span> Threats
                    </div>
                    <span class="font-black text-white text-sm uppercase tracking-wide">${threatLevel}</span>
                </div>
            </div>
        </div>

        <!-- 4 Grid Containers -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
            <!-- Strengths -->
            <div class="bg-zinc-900 border border-emerald-500/40 rounded-2xl p-6 shadow-sm flex flex-col">
                <div class="flex items-center justify-between pb-4 border-b border-zinc-800/80 mb-4">
                    <span class="text-emerald-400 font-black text-lg tracking-wider uppercase flex items-center gap-2.5">
                        <i class="fas fa-check-circle text-xl"></i> STRENGTHS
                    </span>
                    <span class="text-xl bg-emerald-950 text-emerald-400 font-mono font-black px-4 py-1 rounded-xl border border-emerald-500/40 shadow-sm">${sCount}</span>
                </div>
                <div class="max-h-72 overflow-y-auto pr-1 flex-1">
                    ${renderCardItems(analysis.strengths, 'text-emerald-400', 'border-emerald-500/40')}
                </div>
            </div>

            <!-- Weaknesses -->
            <div class="bg-zinc-900 border border-red-500/40 rounded-2xl p-6 shadow-sm flex flex-col">
                <div class="flex items-center justify-between pb-4 border-b border-zinc-800/80 mb-4">
                    <span class="text-red-400 font-black text-lg tracking-wider uppercase flex items-center gap-2.5">
                        <i class="fas fa-times-circle text-xl"></i> WEAKNESSES
                    </span>
                    <span class="text-xl bg-red-950 text-red-400 font-mono font-black px-4 py-1 rounded-xl border border-red-500/40 shadow-sm">${wCount}</span>
                </div>
                <div class="max-h-72 overflow-y-auto pr-1 flex-1">
                    ${renderCardItems(analysis.weaknesses, 'text-red-400', 'border-red-500/40')}
                </div>
            </div>

            <!-- Opportunities -->
            <div class="bg-zinc-900 border border-amber-500/40 rounded-2xl p-6 shadow-sm flex flex-col">
                <div class="flex items-center justify-between pb-4 border-b border-zinc-800/80 mb-4">
                    <span class="text-amber-400 font-black text-lg tracking-wider uppercase flex items-center gap-2.5">
                        <i class="fas fa-lightbulb text-xl"></i> OPPORTUNITIES
                    </span>
                    <span class="text-xl bg-amber-950 text-amber-400 font-mono font-black px-4 py-1 rounded-xl border border-amber-500/40 shadow-sm">${oCount}</span>
                </div>
                <div class="max-h-72 overflow-y-auto pr-1 flex-1">
                    ${renderCardItems(analysis.opportunities, 'text-amber-400', 'border-amber-500/40')}
                </div>
            </div>

            <!-- Threats: Outlined in purple -->
            <div class="bg-zinc-900 border border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.12)] rounded-2xl p-6 flex flex-col">
                <div class="flex items-center justify-between pb-4 border-b border-zinc-800/80 mb-4">
                    <span class="text-purple-400 font-black text-lg tracking-wider uppercase flex items-center gap-2.5">
                        <i class="fas ${threatStyles.icon} text-xl"></i> THREATS
                    </span>
                    <span class="text-sm uppercase font-mono font-black px-4 py-1.5 rounded-xl border ${threatStyles.badge} shadow-sm tracking-widest">
                        ${threatStyles.pillText}
                    </span>
                </div>
                <div class="space-y-3 max-h-72 overflow-y-auto pr-1 flex-1 flex flex-col justify-center">
                    ${analysis.threats && analysis.threats.length > 0 ? analysis.threats.map(t => `
                        <div class="bg-zinc-950 p-4 rounded-xl border border-purple-900/40 text-sm font-mono text-zinc-200 flex items-start gap-3 shadow-inner">
                            <i class="fas fa-exclamation-triangle text-purple-400 mt-0.5 text-base flex-shrink-0"></i>
                            <span class="leading-relaxed">${t}</span>
                        </div>
                    `).join('') : `
                        <div class="bg-zinc-950 p-5 rounded-xl border border-zinc-800 text-center text-zinc-300 font-mono text-sm shadow-inner">
                            <i class="fas fa-shield-check text-emerald-400 text-3xl mb-2.5 block"></i>
                            <span class="font-bold text-white text-base block mb-0.5">Status: Optimal</span>
                            <span class="text-zinc-400 text-xs">No retention risks detected for this module.</span>
                        </div>
                    `}
                </div>
            </div>
        </div>
    `;
}

// ============================================================================
// INTERACTIVE CONSTELLATION PARTICLE MESH (Cursor & Click Reactive, Shop Colors)
// ============================================================================
function spawnClickShockwave(x, y) {
    const ring = document.createElement('div');
    ring.className = 'click-pulse-ring';
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 650);

    if (window.__triggerParticleBurst) {
        window.__triggerParticleBurst(x, y);
    }
}

(function initInteractiveMesh() {
    const canvas = document.getElementById('interactive-bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = 0;
    let height = 0;
    const nodes = [];
    const burstSparks = [];
    const pulseWaves = [];
    const mouse = { x: -9999, y: -9999, active: false };

    function readActiveThemeColors() {
        const styles = getComputedStyle(document.body);
        return {
            primary: (styles.getPropertyValue('--color-theme-400') || '#7ef9e8').trim(),
            secondary: (styles.getPropertyValue('--accent-secondary') || '#96ff52').trim()
        };
    }

    function hexToRgb(hex) {
        const clean = hex.replace('#', '');
        if (clean.length === 3) {
            return {
                r: parseInt(clean[0] + clean[0], 16),
                g: parseInt(clean[1] + clean[1], 16),
                b: parseInt(clean[2] + clean[2], 16)
            };
        }
        const num = parseInt(clean, 16);
        if (Number.isNaN(num)) return { r: 126, g: 249, b: 232 };
        return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    }

    function populateNodes() {
        nodes.length = 0;
        const targetCount = Math.min(95, Math.max(42, Math.floor((width * height) / 18000)));
        for (let i = 0; i < targetCount; i++) {
            const speed = 0.25 + Math.random() * 0.45;
            const angle = Math.random() * Math.PI * 2;
            nodes.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                baseVx: Math.cos(angle) * speed,
                baseVy: Math.sin(angle) * speed,
                radius: 1.4 + Math.random() * 1.8,
                alt: i % 4 === 0,
                energy: 0
            });
        }
    }

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        populateNodes();
    }

    window.__triggerParticleBurst = function(x, y) {
        pulseWaves.push({ x, y, r: 8, maxR: 220, alpha: 0.7 });

        // Push & energize nearby constellation nodes
        nodes.forEach(n => {
            const dx = n.x - x;
            const dy = n.y - y;
            const dist = Math.hypot(dx, dy);
            if (dist < 220 && dist > 0.5) {
                const force = (1 - dist / 220) * 3.8;
                n.vx += (dx / dist) * force;
                n.vy += (dy / dist) * force;
                n.energy = 1;
            }
        });

        // Emit radial spark particles
        for (let i = 0; i < 14; i++) {
            const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.3;
            const spd = 2.2 + Math.random() * 2.8;
            burstSparks.push({
                x,
                y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                life: 1,
                alt: i % 2 === 1
            });
        }
    };

    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        mouse.active = true;
    });

    window.addEventListener('mouseleave', () => {
        mouse.active = false;
    });

    window.addEventListener('click', (e) => {
        spawnClickShockwave(e.clientX, e.clientY);
    });

    window.addEventListener('resize', resize);
    resize();

    function draw() {
        ctx.fillStyle = '#090b0d';
        ctx.fillRect(0, 0, width, height);

        const colors = readActiveThemeColors();
        const rgb1 = hexToRgb(colors.primary);
        const rgb2 = hexToRgb(colors.secondary);

        // Soft radial cursor aura
        if (mouse.active) {
            const grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 190);
            grad.addColorStop(0, `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, 0.11)`);
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(mouse.x, mouse.y, 190, 0, Math.PI * 2);
            ctx.fill();
        }

        // Update nodes & gently ease velocities back to ambient drift
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];

            if (mouse.active) {
                const dx = mouse.x - n.x;
                const dy = mouse.y - n.y;
                const dist = Math.hypot(dx, dy);
                if (dist < 185 && dist > 1) {
                    const pull = (1 - dist / 185) * 0.045;
                    n.vx += (dx / dist) * pull;
                    n.vy += (dy / dist) * pull;
                    n.energy = Math.max(n.energy, 1 - dist / 185);
                }
            }

            n.vx = n.vx * 0.96 + n.baseVx * 0.04;
            n.vy = n.vy * 0.96 + n.baseVy * 0.04;
            n.energy *= 0.94;

            n.x += n.vx;
            n.y += n.vy;

            if (n.x < -20) n.x = width + 20;
            if (n.x > width + 20) n.x = -20;
            if (n.y < -20) n.y = height + 20;
            if (n.y > height + 20) n.y = -20;
        }

        // Draw constellation filaments between nearby nodes
        for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            for (let j = i + 1; j < nodes.length; j++) {
                const b = nodes[j];
                const dist = Math.hypot(a.x - b.x, a.y - b.y);
                if (dist < 130) {
                    const alpha = (1 - dist / 130) * (0.14 + Math.max(a.energy, b.energy) * 0.28);
                    ctx.strokeStyle = `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${alpha})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }

            // Luminous filaments from cursor to nearby nodes
            if (mouse.active) {
                const mDist = Math.hypot(a.x - mouse.x, a.y - mouse.y);
                if (mDist < 175) {
                    const c = a.alt ? rgb2 : rgb1;
                    const alpha = (1 - mDist / 175) * 0.45;
                    ctx.strokeStyle = `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(mouse.x, mouse.y);
                    ctx.lineTo(a.x, a.y);
                    ctx.stroke();
                }
            }
        }

        // Draw nodes
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            const c = n.alt ? rgb2 : rgb1;
            const alpha = 0.28 + n.energy * 0.65;
            ctx.fillStyle = `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})`;
            ctx.beginPath();
            ctx.arc(n.x, n.y, n.radius + n.energy * 1.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw expanding click pulse waves
        for (let i = pulseWaves.length - 1; i >= 0; i--) {
            const w = pulseWaves[i];
            w.r += 5.5;
            w.alpha *= 0.93;
            ctx.strokeStyle = `rgba(${rgb1.r}, ${rgb1.g}, ${rgb1.b}, ${w.alpha})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
            ctx.stroke();
            if (w.r >= w.maxR || w.alpha < 0.02) pulseWaves.splice(i, 1);
        }

        // Draw click burst sparks
        for (let i = burstSparks.length - 1; i >= 0; i--) {
            const s = burstSparks[i];
            const c = s.alt ? rgb2 : rgb1;
            s.x += s.vx;
            s.y += s.vy;
            s.vx *= 0.94;
            s.vy *= 0.94;
            s.life *= 0.91;

            ctx.fillStyle = `rgba(${c.r}, ${c.g}, ${c.b}, ${s.life})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2);
            ctx.fill();

            if (s.life < 0.03) burstSparks.splice(i, 1);
        }

        requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
})();