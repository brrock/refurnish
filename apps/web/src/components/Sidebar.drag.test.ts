import { describe, expect, it } from "vite-plus/test";
import { type CollisionDetection } from "@dnd-kit/core";
import type { SortingStrategy } from "@dnd-kit/sortable";
import {
  createSidebarCollisionDetection,
  createSidebarSortingStrategy,
  restrictBelowSidebarLabel,
  restrictCarriedRowsToScrollContent,
} from "./Sidebar.drag";
import {
  resolveSidebarDropTarget,
  sidebarListItemId,
  sidebarMarkerId,
  type SidebarListItem,
  type SidebarListMarker,
  type SidebarSection,
} from "./Sidebar.logic";

const thread = (key: string, section: SidebarSection): SidebarListItem => ({
  kind: "thread",
  key,
  section,
});
const marker = (marker: SidebarListMarker): SidebarListItem => ({ kind: "marker", marker });
const pinnedHeader = marker("pinned-header");
const divider = marker("pinned-divider");
const settledHeader = marker("settled-header");
const stationary = { x: 0, y: 0, scaleX: 1, scaleY: 1 };

function layout(
  items: readonly SidebarListItem[],
  active: string,
  over: string,
  scale = 1,
  cardHeight = 82,
) {
  let top = 100;
  const rects = items.map((item) => {
    const boundary =
      item.kind === "marker" &&
      (item.marker === "pinned-header" ||
        item.marker === "pinned-divider" ||
        item.marker === "groups-header");
    const height =
      item.kind === "group" || (item.kind === "thread" && item.group !== undefined)
        ? 36 * scale
        : item.kind === "thread"
          ? (item.section === "pinned" || item.section === "active" ? cardHeight : 36) * scale
          : boundary
            ? 24 * scale
            : (item.marker.endsWith("placeholder") ? 0 : 32) * scale;
    const rect = { top, height, bottom: top + height, left: 0, right: 260, width: 260 };
    top += height + (boundary || height === 0 ? 0 : 1);
    return rect;
  });
  const activeIndex = items.findIndex((item) => sidebarListItemId(item) === active);
  return {
    activeIndex,
    overIndex: items.findIndex((item) => sidebarListItemId(item) === over),
    activeNodeRect: rects[activeIndex]!,
    rects,
    index: 0,
  } satisfies Parameters<SortingStrategy>[0];
}

function preview(
  input: Parameters<typeof createSidebarSortingStrategy>[0],
  active: string,
  over: string,
  scale = 1,
) {
  const strategy = createSidebarSortingStrategy(input);
  const args = layout(input.items, active, over, scale);
  return new Map(
    input.items.map((item, index) => [sidebarListItemId(item), strategy({ ...args, index })]),
  );
}

describe("sidebar collision detection", () => {
  function collisionArgs(blockedAboveSource = false) {
    const rows = [thread("source", "active"), thread("blocked", "active")];
    const items = [
      pinnedHeader,
      divider,
      ...(blockedAboveSource ? rows.toReversed() : rows),
      settledHeader,
      marker("settled-placeholder"),
    ];
    const { rects, activeIndex, overIndex } = layout(items, "source", "blocked");
    const collisionRect = rects[overIndex]!;
    return {
      active: {
        id: "source",
        data: { current: {} },
        rect: { current: { initial: rects[activeIndex]!, translated: collisionRect } },
      },
      collisionRect,
      droppableRects: new Map(items.map((item, index) => [sidebarListItemId(item), rects[index]!])),
      droppableContainers: items.map((item, index) => ({
        id: sidebarListItemId(item),
        key: sidebarListItemId(item),
        disabled: false,
        data: { current: {} },
        node: { current: null },
        rect: { current: rects[index]! },
      })),
      pointerCoordinates: null,
    } satisfies Parameters<CollisionDetection>[0];
  }

  // regression: a group taller than the rows above it could not reach the first slot, because
  // the label clamp stops its heading before the middle of the block gets near the first row.
  it("moves a group by its leading edge and skips its own members", () => {
    const items: SidebarListItem[] = [
      pinnedHeader,
      divider,
      marker("active-placeholder"),
      thread("a", "active"),
      thread("b", "active"),
      { kind: "group", key: "heading", section: "active", group: "G" },
      ...["g1", "g2", "g3", "g4"].map((key): SidebarListItem => ({
        kind: "thread",
        key,
        section: "active",
        group: "G",
      })),
      thread("c", "active"),
      settledHeader,
    ];
    const { rects, activeIndex } = layout(items, "heading", "heading");
    const home = rects[activeIndex]!;
    const rectOf = (id: string) =>
      rects[items.findIndex((item) => sidebarListItemId(item) === id)]!;
    const checked: string[] = [];
    const detect = createSidebarCollisionDetection(
      (id) => {
        checked.push(id);
        return true;
      },
      { items },
    );
    const over = (top: number) => {
      const collisionRect = { ...home, top, bottom: top + home.height };
      return detect({
        active: {
          id: "heading",
          data: { current: {} },
          rect: { current: { initial: home, translated: collisionRect } },
        },
        collisionRect,
        droppableRects: new Map(
          items.map((item, index) => [sidebarListItemId(item), rects[index]!]),
        ),
        droppableContainers: [],
        pointerCoordinates: null,
      })[0]?.id;
    };
    expect(over(home.top + 20)).toBe("heading");
    expect(checked).toEqual([]);
    // The top edge passes the middle of the row above: one row up.
    expect(over(rectOf("b").top + 40)).toBe("b");
    // The heading rests on the first row while the middle of the block is still far below it.
    expect(over(rectOf("a").top)).toBe(sidebarMarkerId("active-placeholder"));
    // The bottom edge passes the middle of the row below the last member.
    expect(over(home.top + 42)).toBe("c");
    expect(checked).not.toContain("g1");
  });

  it.each([true, false])(
    "pins a thread over the room below a pinned group, with Needs you: %s",
    (needs) => {
      const items: SidebarListItem[] = [
        pinnedHeader,
        { kind: "group", key: "heading:P", section: "pinned", group: "P" },
        { kind: "thread", key: "p1", section: "pinned", group: "P", hidden: true },
        divider,
        marker("groups-header"),
        { kind: "group", key: "heading:G", section: "active", group: "G" },
        ...(needs ? [marker("needs-header"), thread("asks", "active")] : []),
        marker("idle-header"),
        thread("source", "active"),
        settledHeader,
      ];
      const { rects, activeIndex } = layout(items, "source", "source");
      const home = rects[activeIndex]!;
      const boundary = rects[items.indexOf(divider)]!;
      const boundaryNode = {
        querySelector: () => ({ getBoundingClientRect: () => boundary }),
      } as unknown as HTMLElement;
      const detect = createSidebarCollisionDetection(
        (id) => resolveSidebarDropTarget(items, "source", id) !== null,
        { items, activationY: home.top + home.height / 2 },
      );
      const over = (center: number) => {
        const collisionRect = {
          ...home,
          top: center - home.height / 2,
          bottom: center + home.height / 2,
        };
        const id = detect({
          ...collisionArgs(),
          active: {
            id: "source",
            data: { current: {} },
            rect: { current: { initial: home, translated: collisionRect } },
          },
          collisionRect,
          pointerCoordinates: { x: 130, y: center },
          droppableRects: new Map(
            items.map((item, index) => [sidebarListItemId(item), rects[index]!]),
          ),
          droppableContainers: items.map((item, index) => ({
            id: sidebarListItemId(item),
            key: sidebarListItemId(item),
            disabled: false,
            data: { current: {} },
            node: { current: item === divider ? boundaryNode : null },
            rect: { current: rects[index]! },
          })),
        })[0]?.id;
        return resolveSidebarDropTarget(items, "source", String(id));
      };
      const middle = (id: string) => {
        const rect = rects[items.findIndex((item) => sidebarListItemId(item) === id)]!;
        return rect.top + rect.height / 2;
      };
      expect(over(middle("heading:G"))).toMatchObject({ section: "active", group: "G" });
      expect(over(middle(sidebarMarkerId("groups-header")))).toMatchObject({
        section: "pinned",
        group: null,
      });
      expect(over(middle("heading:P"))).toMatchObject({ section: "pinned", group: "P" });
    },
  );

  // regression: only the top edge of the empty Idle box took a thread out of its group
  it.each([4, 18, 32])("takes a thread out of its group %spx into the empty Idle box", (into) => {
    const items: SidebarListItem[] = [
      pinnedHeader,
      divider,
      marker("groups-header"),
      { kind: "group", key: "heading", section: "active", group: "G" },
      { kind: "thread", key: "source", section: "active", group: "G" },
      { kind: "thread", key: "g2", section: "active", group: "G" },
      marker("needs-header"),
      thread("asks", "active"),
      marker("active-placeholder"),
      marker("working-header"),
      thread("runs", "working"),
      settledHeader,
    ];
    const args = layout(items, "source", "source");
    const { rects, activeIndex } = args;
    const strategy = createSidebarSortingStrategy({
      items,
      settledOrder: [],
      settledExpanded: false,
    });
    const liveRect = (index: number) => {
      const rect = rects[index]!;
      const y = strategy({ ...args, index })?.y ?? 0;
      return y === 0 ? rect : { ...rect, top: rect.top + y, bottom: rect.bottom + y };
    };
    const home = rects[activeIndex]!;
    const slot = rects[8]!;
    const boundary = rects[1]!;
    const center = slot.top + into;
    const collisionRect = {
      ...home,
      top: center - home.height / 2,
      bottom: center + home.height / 2,
    };
    const id = createSidebarCollisionDetection(
      (id) => resolveSidebarDropTarget(items, "source", id) !== null,
      { items, activationY: home.top + home.height / 2 },
    )({
      ...collisionArgs(),
      active: {
        id: "source",
        data: { current: {} },
        rect: { current: { initial: home, translated: collisionRect } },
      },
      collisionRect,
      pointerCoordinates: { x: 130, y: center },
      droppableRects: new Map(items.map((item, index) => [sidebarListItemId(item), rects[index]!])),
      droppableContainers: items.map((item, index) => ({
        id: sidebarListItemId(item),
        key: sidebarListItemId(item),
        disabled: false,
        data: { current: {} },
        node: {
          current:
            item === divider
              ? ({
                  querySelector: () => ({ getBoundingClientRect: () => boundary }),
                } as unknown as HTMLElement)
              : ({ getBoundingClientRect: () => liveRect(index) } as unknown as HTMLElement),
        },
        rect: { current: rects[index]! },
      })),
    })[0]?.id;
    expect(resolveSidebarDropTarget(items, "source", String(id))).toMatchObject({
      section: "active",
      group: null,
    });
  });

  it("carries a group into Pinned and back, past the single pins", () => {
    const items: SidebarListItem[] = [
      pinnedHeader,
      thread("pin", "pinned"),
      divider,
      marker("groups-header"),
      { kind: "group", key: "heading", section: "active", group: "G" },
      { kind: "thread", key: "g1", section: "active", group: "G" },
      marker("needs-header"),
      thread("asks", "active"),
      settledHeader,
    ];
    const { rects, activeIndex } = layout(items, "heading", "heading");
    const home = rects[activeIndex]!;
    const detect = createSidebarCollisionDetection(
      (id) => resolveSidebarDropTarget(items, "heading", id) !== null,
      { items },
    );
    const over = (top: number) => {
      const collisionRect = { ...home, top, bottom: top + home.height };
      const id = detect({
        ...collisionArgs(),
        active: {
          id: "heading",
          data: { current: {} },
          rect: { current: { initial: home, translated: collisionRect } },
        },
        collisionRect,
        droppableRects: new Map(
          items.map((item, index) => [sidebarListItemId(item), rects[index]!]),
        ),
      })[0]?.id;
      return resolveSidebarDropTarget(items, "heading", String(id));
    };
    // Needs you takes no drop, so a group carried down over it stays home.
    expect(over(rects[7]!.top)).toMatchObject({ stays: true });
    expect(over(rects[3]!.top)).toMatchObject({ section: "pinned", nextGroup: null });
    expect(over(rects[1]!.top)).toMatchObject({
      section: "pinned",
      rows: ["heading", "g1", "pin"],
    });
  });

  it.each([
    { sourceSection: "active", pins: 0 },
    { sourceSection: "active", pins: 1 },
    { sourceSection: "pinned", pins: 1 },
    { sourceSection: "settled", pins: 1 },
  ] as const)(
    "switches on crossing the divider row from $sourceSection with $pins pins",
    ({ sourceSection, pins }) => {
      const items = [
        pinnedHeader,
        ...(pins ? [thread("p", "pinned")] : []),
        ...(sourceSection === "pinned" ? [thread("source", "pinned")] : []),
        divider,
        thread("a", "active"),
        ...(sourceSection === "active" ? [thread("source", "active")] : []),
        settledHeader,
        ...(sourceSection === "settled" ? [thread("source", "settled")] : []),
      ];
      const { rects, activeIndex } = layout(items, "source", "a");
      const sourceRect = rects[activeIndex]!;
      let boundaryTop = 300;
      const boundaryNode = {
        querySelector: () => ({
          getBoundingClientRect: () => ({
            top: boundaryTop,
            bottom: boundaryTop + 16,
            left: 0,
            right: 260,
          }),
        }),
      } as unknown as HTMLElement;
      const detector = createSidebarCollisionDetection(() => true, {
        items,
        activationY: sourceSection === "pinned" ? 200 : 600,
      });
      const at = (center: number) => {
        const collisionRect = {
          ...sourceRect,
          top: center - sourceRect.height / 2,
          bottom: center + sourceRect.height / 2,
        };
        const args = {
          ...collisionArgs(),
          active: {
            id: "source",
            data: { current: {} },
            rect: { current: { initial: sourceRect, translated: collisionRect } },
          },
          collisionRect,
          pointerCoordinates: { x: 130, y: center },
          droppableRects: new Map(
            items.map((item, index) => [sidebarListItemId(item), rects[index]!]),
          ),
          droppableContainers: items.map((item, index) => ({
            id: sidebarListItemId(item),
            key: sidebarListItemId(item),
            disabled: false,
            data: { current: {} },
            node: {
              current:
                item === divider
                  ? boundaryNode
                  : item === settledHeader
                    ? ({ getBoundingClientRect: () => ({ top: 600 }) } as unknown as HTMLElement)
                    : null,
            },
            rect: { current: rects[index]! },
          })),
        };
        const over = detector(args)[0];
        return over ? resolveSidebarDropTarget(items, "source", String(over.id))?.section : null;
      };
      expect(at(330)).toBe("active");
      expect(at(317)).toBe("active");
      expect(at(316)).toBe("pinned");
      boundaryTop = 400;
      expect(at(316)).toBe("pinned");
      expect(at(399)).toBe("pinned");
      expect(at(400)).toBe("active");
      boundaryTop = 300;
      expect(at(400)).toBe("active");
      expect(at(317)).toBe("active");
      // Autoscroll carries the divider past a stationary pointer.
      for (const rect of rects) rect.top += 10;
      boundaryTop += 10;
      expect(at(317)).toBe("pinned");
    },
  );

  it("scans active rows including group headings when history shelves are hidden", () => {
    const items: SidebarListItem[] = [
      pinnedHeader,
      divider,
      { kind: "group", key: "group:active:G", section: "active", group: "G" },
      { kind: "thread", key: "g1", section: "active", group: "G" },
      thread("source", "active"),
    ];
    const { rects, activeIndex } = layout(items, "source", "g1");
    const sourceRect = rects[activeIndex]!;
    const headingRect = rects[2]!;
    const boundaryNode = {
      querySelector: () => ({
        getBoundingClientRect: () => ({ top: 0, bottom: 16, left: 0, right: 260 }),
      }),
    } as unknown as HTMLElement;
    const detector = createSidebarCollisionDetection(
      (id) => resolveSidebarDropTarget(items, "source", id)?.group === "G",
      { items, activationY: sourceRect.top + sourceRect.height / 2 },
    );
    const center = headingRect.top + headingRect.height / 2;
    const collisionRect = {
      ...sourceRect,
      top: center - sourceRect.height / 2,
      bottom: center + sourceRect.height / 2,
    };
    const over = detector({
      ...collisionArgs(),
      active: {
        id: "source",
        data: { current: {} },
        rect: { current: { initial: sourceRect, translated: collisionRect } },
      },
      collisionRect,
      pointerCoordinates: { x: 130, y: center },
      droppableRects: new Map(items.map((item, index) => [sidebarListItemId(item), rects[index]!])),
      droppableContainers: items.map((item, index) => ({
        id: sidebarListItemId(item),
        key: sidebarListItemId(item),
        disabled: false,
        data: { current: {} },
        node: { current: item === divider ? boundaryNode : null },
        rect: { current: rects[index]! },
      })),
    })[0];
    expect(over?.id).toBe("group:active:G");
    expect(resolveSidebarDropTarget(items, "source", String(over!.id))?.group).toBe("G");
  });
});

describe("sidebar drag projection", () => {
  it.each([["a2", "a1"]])(
    "restores every row and marker when dragging %s out after hovering %s",
    (active, over) => {
      const items = [
        pinnedHeader,
        thread("p", "pinned"),
        divider,
        marker("active-placeholder"),
        thread("a1", "active"),
        thread("a2", "active"),
        marker("snoozed-header"),
        thread("z", "snoozed"),
        settledHeader,
        marker("settled-placeholder"),
        thread("s", "settled"),
      ];
      const input = {
        items,
        settledOrder: ["z", "s"],
        settledExpanded: true,
        snoozedThreadCount: 1,
      };
      const reordered = preview(input, active, over);
      expect([...reordered.values()].some((transform) => transform?.y !== 0)).toBe(true);

      const restored = preview({ ...input, enabled: false }, active, over);
      for (const transform of restored.values()) expect(transform).toEqual(stationary);

      expect(preview({ ...input, enabled: true }, active, over)).toEqual(reordered);
    },
  );

  const pinned = [
    pinnedHeader,
    thread("p1", "pinned"),
    thread("p2", "pinned"),
    divider,
    thread("a1", "active"),
    settledHeader,
    thread("s1", "settled"),
  ];

  it("keeps the pinned header above the gap when a lower pin moves to the top", () => {
    const result = preview(
      { items: pinned, settledOrder: [], settledExpanded: true },
      "p2",
      sidebarMarkerId("pinned-header"),
    );
    expect(result.get(sidebarMarkerId("pinned-header"))).toEqual(stationary);
    expect(result.get("p1")).toEqual({ ...stationary, y: 83 });
    expect(result.get(sidebarMarkerId("pinned-divider"))).toEqual(stationary);
    expect(result.get("a1")).toEqual(stationary);
  });

  it.each([["a1", -83, 0]] as const)(
    "opens the active pointer slot over %s without adding an empty pinned row",
    (over, a1Offset, a2Offset) => {
      const items = [
        pinnedHeader,
        thread("p", "pinned"),
        divider,
        thread("a1", "active"),
        thread("a2", "active"),
        settledHeader,
        thread("s", "settled"),
      ];
      const result = preview({ items, settledOrder: [], settledExpanded: true }, "p", over);
      expect(result.get(sidebarMarkerId("pinned-header"))).toEqual(stationary);
      expect(result.get(sidebarMarkerId("pinned-divider"))?.y).toBe(-83);
      expect(result.get("a1")?.y).toBe(a1Offset);
      expect(result.get("a2")?.y).toBe(a2Offset);
      expect(result.get(sidebarMarkerId("settled-header"))?.y).toBe(0);
    },
  );

  // The Idle heading sits under the drag boundary and travels with the rest, both ways.
  it("keeps the Idle heading above its rows when a row moves between Pinned and Idle", () => {
    const items = [
      pinnedHeader,
      thread("p", "pinned"),
      divider,
      marker("idle-header"),
      thread("a1", "active"),
      thread("a2", "active"),
      settledHeader,
      thread("s", "settled"),
    ];
    const input = { items, settledOrder: [], settledExpanded: true };
    const idle = sidebarMarkerId("idle-header");
    const unpin = preview(input, "p", "a1");
    expect(
      [sidebarMarkerId("pinned-divider"), idle, "a1", "a2"].map((id) => unpin.get(id)?.y),
    ).toEqual([-83, -83, -83, 0]);
    const pin = preview(input, "a1", "p");
    expect(
      ["p", sidebarMarkerId("pinned-divider"), idle, "a2"].map((id) => pin.get(id)?.y),
    ).toEqual([83, 83, 83, 0]);
    expect(pin.get(sidebarMarkerId("settled-header"))?.y).toBe(0);
    // A drop on the heading lands first in Idle; a drop above the boundary pins.
    expect(resolveSidebarDropTarget(items, "p", idle)).toMatchObject({
      section: "active",
      pinnedOrder: [],
      activeOrder: ["p", "a1", "a2"],
    });
    expect(resolveSidebarDropTarget(items, "a2", "p")).toMatchObject({
      section: "pinned",
      pinnedOrder: ["a2", "p"],
      activeOrder: ["a1"],
    });
    // The lone Idle row leaving shows the empty slot under the heading.
    const lone = items.filter((item) => sidebarListItemId(item) !== "a2");
    const leaving = preview(
      {
        items: [...lone.slice(0, 4), marker("active-placeholder"), ...lone.slice(4)],
        settledOrder: [],
        settledExpanded: true,
      },
      "a1",
      "p",
    );
    expect(leaving.get(idle)?.y).toBe(83);
    expect(leaving.get(sidebarMarkerId("active-placeholder"))?.y).toBe(83);
  });

  it("uses the canonical settled rank and the destination's slim height", () => {
    const items = [
      pinnedHeader,
      thread("p", "pinned"),
      divider,
      thread("a", "active"),
      settledHeader,
      thread("s1", "settled"),
      thread("s2", "settled"),
    ];
    const result = preview(
      { items, settledOrder: ["s1", "a", "s2"], settledExpanded: true },
      "a",
      "s2",
    );
    expect(result.get(sidebarMarkerId("settled-header"))?.y).toBe(-46);
    expect(result.get("s1")?.y).toBe(-46);
    expect(result.get("s2")?.y).toBe(-9);
  });

  it.each([["a1", 83]] as const)(
    "reserves a full card at the pointer slot over %s when a slim row enters Active",
    (over, firstOffset) => {
      const items = [
        pinnedHeader,
        thread("p", "pinned"),
        divider,
        thread("a1", "active"),
        thread("a2", "active"),
        settledHeader,
        thread("s", "settled"),
      ];
      const result = preview({ items, settledOrder: [], settledExpanded: true }, "s", over);
      expect(result.get("a1")?.y).toBe(firstOffset);
      expect(result.get("a2")?.y).toBe(83);
      expect(result.get(sidebarMarkerId("settled-header"))?.y).toBe(83);
    },
  );

  it.each(["active", "settled"] as const)(
    "keeps bottom-pinned shelves in place when %s lists a collapsed group",
    (section) => {
      const collapsed: SidebarListItem[] = [
        { kind: "group", key: "heading", section, group: "G" },
        { kind: "thread", key: "g1", section, group: "G", hidden: true },
      ];
      const items = [
        pinnedHeader,
        divider,
        // Groups list above ungrouped threads in Active.
        ...(section === "active" ? collapsed : []),
        thread("a1", "active"),
        thread("a2", "active"),
        settledHeader,
        marker("settled-placeholder"),
        thread("s1", "settled"),
        ...(section === "settled" ? collapsed : []),
      ];
      const isHidden = (item: SidebarListItem) => item.kind === "thread" && item.hidden === true;
      const mounted = layout(
        items.filter((item) => !isHidden(item)),
        "a1",
        "a2",
      );
      // Collapsed members mount no row, so dnd-kit leaves holes; the shelf sits 200px lower.
      const rects: typeof mounted.rects = Array(items.length);
      let next = 0;
      for (const [index, item] of items.entries()) {
        if (isHidden(item)) continue;
        const rect = mounted.rects[next++]!;
        rects[index] =
          index >= items.indexOf(settledHeader)
            ? { ...rect, top: rect.top + 200, bottom: rect.bottom + 200 }
            : rect;
      }
      const strategy = createSidebarSortingStrategy({
        items,
        settledOrder: [],
        settledExpanded: true,
      });
      const a2 = items.findIndex((item) => sidebarListItemId(item) === "a2");
      const args = { ...mounted, rects, activeIndex: a2 - 1, overIndex: a2 };
      expect(strategy({ ...args, index: a2 })?.y).toBe(-83);
      for (const id of [sidebarMarkerId("settled-header"), "s1", "heading"]) {
        expect(
          strategy({ ...args, index: items.findIndex((item) => sidebarListItemId(item) === id) }),
        ).toEqual(stationary);
      }
    },
  );

  it("updates the projection when the target or measured geometry changes", () => {
    const strategy = createSidebarSortingStrategy({
      items: pinned,
      settledOrder: [],
      settledExpanded: true,
    });
    const args = layout(pinned, "p1", "p1");
    expect(strategy({ ...args, index: 2 })?.y).toBe(0);
    const moved = strategy({ ...args, index: 2, overIndex: 4 });
    expect(moved?.y).toBe(-83);
    // A row that keeps its offset keeps its transform object, so the row does not render again.
    expect(strategy({ ...args, index: 2, overIndex: 2 })).toBe(moved);
    const smaller = layout(pinned, "p1", "a1", 0.75);
    expect(strategy({ ...smaller, index: 2 })?.y).toBe(-62.5);
  });

  const groupRows = (group: string, section: SidebarSection, keys: readonly string[]) => [
    { kind: "group", key: `heading:${group}`, section, group } as const,
    ...keys.map((key) => ({ kind: "thread", key, section, group }) as const),
  ];

  it("keeps a group heading with its rows while a thread or the group moves", () => {
    const items: SidebarListItem[] = [
      pinnedHeader,
      ...groupRows("P", "pinned", ["p1"]),
      thread("pin", "pinned"),
      divider,
      marker("groups-header"),
      ...groupRows("G", "active", ["g1", "g2"]),
      marker("needs-header"),
      thread("asks", "active"),
      marker("idle-header"),
      marker("active-placeholder"),
      thread("a", "active"),
      thread("b", "active"),
      settledHeader,
      marker("settled-placeholder"),
    ];
    const input = { items, settledOrder: [], settledExpanded: true };
    const offsets = (result: ReturnType<typeof preview>, ids: readonly string[]) =>
      ids.map((id) => result.get(id)?.y);
    // The card drops between the members: what follows it makes room, up to its old place.
    const joined = preview(input, "a", "g2");
    expect(
      offsets(joined, ["heading:G", "g1", "g2", "asks", sidebarMarkerId("idle-header"), "b"]),
    ).toEqual([0, 0, 83, 83, 83, 0]);
    // The group drops above the pinned group with all its rows: 3 rows of 37px.
    const pinned = preview(input, "heading:G", "heading:P");
    expect(offsets(pinned, ["heading:P", "p1", "pin"])).toEqual([111, 111, 111]);
    expect(pinned.get("g1")!.y).toBe(pinned.get("g2")!.y);
    // The only group left, so the room above it leaves too and what follows closes the gap.
    expect(pinned.get("asks")!.y).toBeLessThan(0);
    expect(pinned.get("b")!.y).toBe(pinned.get("asks")!.y);
  });

  it("gives the hidden rows of a closed group no room while dragging", () => {
    const items: SidebarListItem[] = [
      pinnedHeader,
      divider,
      marker("groups-header"),
      { kind: "group", key: "heading:F", section: "active", group: "F", collapsed: true },
      { kind: "thread", key: "done-1", section: "active", group: "F", hidden: true },
      { kind: "thread", key: "done-2", section: "active", group: "F", hidden: true },
      ...groupRows("G", "active", ["g1"]),
      marker("needs-header"),
      thread("asks", "active"),
      marker("idle-header"),
      thread("a", "active"),
      thread("b", "active"),
      settledHeader,
    ];
    const isHidden = (item: SidebarListItem) => item.kind === "thread" && item.hidden === true;
    const mounted = items.filter((item) => !isHidden(item));
    const args = layout(mounted, "a", "g1");
    const rects: typeof args.rects = Array(items.length);
    for (const [index, item] of mounted.entries()) rects[items.indexOf(item)] = args.rects[index]!;
    const strategy = createSidebarSortingStrategy({
      items,
      settledOrder: [],
      settledExpanded: true,
    });
    const indexOf = (id: string) => items.findIndex((item) => sidebarListItemId(item) === id);
    const at = (id: string) =>
      strategy({
        ...args,
        rects,
        activeIndex: indexOf("a"),
        overIndex: indexOf("g1"),
        index: indexOf(id),
      })?.y;
    expect([sidebarMarkerId("groups-header"), "heading:F", "heading:G"].map(at)).toEqual([0, 0, 0]);
    expect(["g1", "asks", sidebarMarkerId("idle-header"), "b"].map(at)).toEqual([83, 83, 83, 0]);
  });

  // regression: #52953 a group drag counted an empty shelf's hint and lifted the bottom shelves
  it("keeps bottom-pinned shelves in place while a group moves", () => {
    const items: SidebarListItem[] = [
      pinnedHeader,
      ...groupRows("P", "pinned", ["p1"]),
      ...groupRows("G", "pinned", ["g1"]),
      divider,
      thread("a", "active"),
      settledHeader,
      marker("settled-placeholder"),
    ];
    const strategy = createSidebarSortingStrategy({
      items,
      settledOrder: [],
      settledExpanded: true,
    });
    const args = layout(items, "heading:G", "heading:P");
    // The shelf sits at the bottom of a taller list, below empty space.
    const rects = args.rects.map((rect, index) =>
      index < 7 ? rect : { ...rect, top: rect.top + 300, bottom: rect.bottom + 300 },
    );
    expect(strategy({ ...args, rects, index: 1 })?.y).toBe(74);
    expect(strategy({ ...args, rects, index: 7 })?.y).toBe(0);
  });

  it("keeps bottom-pinned Working and history shelves in place while active rows reorder", () => {
    const items: SidebarListItem[] = [
      pinnedHeader,
      divider,
      thread("a1", "active"),
      thread("a2", "active"),
      marker("working-header"),
      thread("w1", "working"),
      settledHeader,
      marker("settled-placeholder"),
      thread("s1", "settled"),
    ];
    const strategy = createSidebarSortingStrategy({
      items,
      settledOrder: [],
      settledExpanded: true,
    });
    const args = layout(items, "a1", "a2");
    const workingIndex = items.findIndex(
      (item) => item.kind === "marker" && item.marker === "working-header",
    );
    const rects = args.rects.map((rect, index) =>
      index < workingIndex ? rect : { ...rect, top: rect.top + 300, bottom: rect.bottom + 300 },
    );
    expect(strategy({ ...args, rects, index: 3 })?.y).toBe(-83);
    for (const index of [workingIndex, workingIndex + 1, workingIndex + 2, workingIndex + 4]) {
      expect(strategy({ ...args, rects, index })).toEqual(stationary);
    }
  });
});

describe("lifted card clearance", () => {
  const rect = (top: number, height: number) => ({
    top,
    bottom: top + height,
    height,
    left: 0,
    right: 260,
    width: 260,
  });
  const apply = (cardTop: number, cardHeight: number, y: number, listTop = 136, offset = 32) =>
    restrictBelowSidebarLabel(
      {
        transform: { ...stationary, y },
        containerNodeRect: rect(listTop, 500),
        draggingNodeRect: rect(cardTop, cardHeight),
        activatorEvent: null,
        active: null,
        activeNodeRect: null,
        over: null,
        overlayNodeRect: null,
        scrollableAncestors: [],
        scrollableAncestorRects: [],
        windowRect: null,
      },
      offset,
    );

  // regression: #10453 the label clamp must not swallow drags that are already below it
  it("preserves pointer movement below the label", () => {
    expect(apply(511, 36, -200).y).toBe(-200);
  });
});

describe("carried group rows", () => {
  const rect = (top: number, height: number) => ({
    top,
    bottom: top + height,
    height,
    left: 0,
    right: 260,
    width: 260,
  });
  // A 416px viewport at y=100 over 520px of content; the heading starts at y=442.
  const apply = (y: number, scrollTop: number, carriedHeight = 74) =>
    restrictCarriedRowsToScrollContent(
      {
        transform: { ...stationary, y },
        containerNodeRect: null,
        draggingNodeRect: rect(442, 36),
        activatorEvent: null,
        active: null,
        activeNodeRect: null,
        over: null,
        overlayNodeRect: null,
        scrollableAncestors: [{ scrollTop } as Element],
        scrollableAncestorRects: [rect(100, 416)],
        windowRect: null,
      },
      { height: carriedHeight, contentHeight: 520 },
    );

  // regression: #52953 members carried past the content end grew the scroll range without limit
  it("stops the heading where its members reach the end of the scroll content", () => {
    expect(apply(200, 0).y).toBe(620 - 74 - 478);
    expect(apply(200, 104).y).toBe(516 - 74 - 478);
  });

  it("lets a group whose members already run past the fold follow the pointer", () => {
    expect(apply(40, 0).y).toBe(40);
    expect(apply(-40, 0).y).toBe(-40);
  });
});
