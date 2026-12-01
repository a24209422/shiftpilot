import { render } from "@testing-library/react";
import { AnswerMarkdown } from "./AnswerMarkdown";

const renderAnswer = (text: string) => render(<AnswerMarkdown text={text} />).container.querySelector(".qaAnswer")!;

describe("AnswerMarkdown", () => {
  it("粗體與行內程式碼變成對應元素，不留星號與反引號", () => {
    const root = renderAnswer("黃志強明天上**晚班**，用 `run_sql` 查到");
    expect(root.querySelector("strong")?.textContent).toBe("晚班");
    expect(root.querySelector("code")?.textContent).toBe("run_sql");
    expect(root.textContent).toBe("黃志強明天上晚班，用 run_sql 查到");
  });

  it("條列與編號分成 ul、ol，換行與空行保留成段落", () => {
    const root = renderAnswer("本週班表：\n- 週一：早班\n- 週二：晚班\n\n要確認：\n1. 時段\n2. 標題");
    expect([...root.children].map((child) => child.tagName)).toEqual(["P", "UL", "P", "OL"]);
    expect([...root.querySelectorAll("ul li")].map((item) => item.textContent)).toEqual(["週一：早班", "週二：晚班"]);
    expect([...root.querySelectorAll("ol li")].map((item) => item.textContent)).toEqual(["時段", "標題"]);
  });

  it("同一段裡的換行用 br 保留", () => {
    const root = renderAnswer("第一行\n第二行");
    expect(root.querySelectorAll("p")).toHaveLength(1);
    expect(root.querySelectorAll("br")).toHaveLength(1);
  });

  it("標題變成粗體段落", () => {
    const root = renderAnswer("## 結論\n可以安排");
    expect(root.querySelector("p strong")?.textContent).toBe("結論");
    expect(root.querySelectorAll("p")).toHaveLength(2);
  });

  it("HTML 標籤只當文字顯示", () => {
    const root = renderAnswer("<img src=x onerror=alert(1)> **注意**");
    expect(root.querySelector("img")).toBeNull();
    expect(root.textContent).toContain("<img src=x onerror=alert(1)>");
  });

  it("沒有成對的星號就原樣顯示", () => {
    expect(renderAnswer("3 * 4 = 12").textContent).toBe("3 * 4 = 12");
  });
});
