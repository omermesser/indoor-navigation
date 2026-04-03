import { EditorCanvas } from "./components/EditorCanvas";
import { EditorMenu } from "./components/EditorMenu";
import { EditorProvider } from "./context/EditorContext";

export const Editor = () => {
  return (
    <EditorProvider>
      <div className="editor-root">
        <EditorMenu />
        <EditorCanvas />
      </div>
    </EditorProvider>
  );
};
