- **Source & Date:** Reddit · Dec 28
- **Identity:** Anonymous · US

---

### How did you end up here?
Honestly? A bit by luck. I did a school project where we had to classify pictures of plants, and it was kind of bad, but I could explain why it was bad. I think that’s what got me through the interview.

### What does a normal week look like?
Less glamorous than I expected. Like, 40% is just data. Cleaning it, figuring out why half the labels are weird. Then maybe 30% debugging training runs, 20% evaluating stuff, and 10% reading papers. And by reading I sometimes mean reading the abstract and staring at one figure.

### Has the whole GPU thing changed how you work?
I can’t really compare, I showed up when it was already all GPUs. But you think about memory all the time. “Out of memory” is basically my coworker at this point.

### Do you use AI tools?
Yeah, a lot. Mostly for boilerplate and libraries I don’t know. But one time it suggested a preprocessing step that leaked test data into training. My scores looked amazing. I was so happy! Then my mentor asked, “Why is it that good?” ...yeah. Now I check anything that touches the data split.

### What project would make someone look ready?
Something small that you actually understand. Train a model, profile it, fix one slow thing, show before and after. Please don’t just clone a giant repo and say you “built an LLM”.

### Do you need a PhD?
For what I do, I don’t think so. A Master’s or engineering degree seems fine. For research jobs it comes up a lot more, from what I hear.

### Anything non-technical you had to learn?
Saying “I don’t trust this result yet” when everyone’s excited. That’s hard when you’re the intern.

### Best and worst part?
Best: when the loss curve finally does what it’s supposed to. Worst: waiting three hours and finding out I had a typo in the config.

> **Key takeaway:** Understand and validate your data and failures — a small model you trained, profiled, and improved beats cloning a huge repo.
