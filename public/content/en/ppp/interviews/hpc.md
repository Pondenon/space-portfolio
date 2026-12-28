- **Source & Date:** Reddit · Dec 28
- **Identity:** Anonymous · US

---

### How did you get the internship?
I liked the C and Unix classes more than was probably healthy. Then I did an MPI project that deadlocked for a week. I talked about that deadlock for most of my interview.

### How much of your week is real performance work?
Maybe 30%? Another 30% is debugging, 25% is build systems, job scripts and infrastructure, and the rest is helping users and reading docs. Nobody warned me about CMake.

### Is CPU work dead now that everyone wants GPUs?
No, no. There’s a lot of energy around porting to GPUs, and you spend ages trying not to move data back and forth. But plenty of code still runs on CPUs and someone has to care about it.

### What should I build to look ready?
Take one thing, say matrix multiplication. Do it serial, OpenMP, CUDA. Profile all three and explain what you see, including when the GPU loses. It will, on small sizes! And put it somewhere I can actually run it.

### PhD, Master’s, engineering degree?
For my kind of job, an engineering degree and proof you can debug seem to go a long way. I haven’t felt like I needed a PhD.

### How do you ask for help without looking lost?
You’re going to look a bit lost, it’s fine. Just don’t come with “it doesn’t work”. Bring the exact error, what you tried and the smallest example that breaks. And don’t wait three days.

### Favourite and least favourite part?
Favourite: you change how you walk through memory and suddenly it’s way faster. Feels like magic, except you can explain it. Least favourite: wrong compiler version. There goes your day.

### Do you use AI?
For scripts and first drafts, sure. But if it says something is faster, I measure it. Advice-wise: learn Linux, how memory works and how to use a profiler before chasing shiny frameworks.

> **Key takeaway:** Master Linux, memory, debugging, and profiling before frameworks — and measure every performance claim yourself, including AI suggestions.
