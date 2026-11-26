import { beforeEach, describe, expect, it } from "vitest";
import {
  createProfileWithBuiltInDomains,
  InMemoryProfileRepository,
  StubIdGenerator,
} from "../__tests__/fixtures.js";
import { addLearningGoal } from "./add-learning-goal.js";
import { updateGoal } from "./update-goal.js";

describe("updateGoal", () => {
  let repo: InMemoryProfileRepository;

  beforeEach(async () => {
    repo = new InMemoryProfileRepository();
    await repo.save(createProfileWithBuiltInDomains());
    await addLearningGoal({ profileRepository: repo, idGenerator: new StubIdGenerator() }, {
      name: "Learn Japanese",
      domainId: "builtin-domain-languages",
    });
  });

  it("updates plain fields", async () => {
    const result = await updateGoal({ profileRepository: repo }, {
      goalId: "goal-1",
      name: "Learn Japanese (N4)",
    });

    expect(result.goal.name).toBe("Learn Japanese (N4)");
    expect(result.goal.progress).toHaveLength(0);
  });

  it("adds a 100% progress entry when status changes to completed", async () => {
    const result = await updateGoal({ profileRepository: repo }, {
      goalId: "goal-1",
      status: "completed",
    });

    expect(result.goal.status).toBe("completed");
    expect(result.goal.progress).toHaveLength(1);
    expect(result.goal.progress[0].percentage).toBe(100);

    const stored = await repo.load();
    expect(stored!.goals[0].progress.at(-1)?.percentage).toBe(100);
    expect(stored!.skills).toHaveLength(0);
  });

  it("applies other field edits alongside completion", async () => {
    const result = await updateGoal({ profileRepository: repo }, {
      goalId: "goal-1",
      status: "completed",
      notes: "Passed the exam",
    });

    expect(result.goal.status).toBe("completed");
    expect(result.goal.notes).toBe("Passed the exam");
    expect(result.goal.progress).toHaveLength(1);
  });

  it("does not add another entry when an already completed goal is saved", async () => {
    await updateGoal({ profileRepository: repo }, { goalId: "goal-1", status: "completed" });
    const result = await updateGoal({ profileRepository: repo }, {
      goalId: "goal-1",
      status: "completed",
      notes: "Edited later",
    });

    expect(result.goal.progress).toHaveLength(1);
  });
});
