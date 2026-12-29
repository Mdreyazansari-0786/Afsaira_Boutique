import type { StackPhoto } from "@/components/three-d/photo-stack";
import { messagePhotos } from "@/content/pages";
import { SplitPage } from "./split-page";

type Props = { title: string; message: string; photo?: StackPhoto; children?: React.ReactNode };

/** Shared layout for short pages: not open yet, not found and errors. */
export function MessagePage({ title, message, photo = messagePhotos.lost, children }: Props) {
  return (
    <SplitPage photo={photo} phone="band">
      <div className="flex flex-col lg:my-auto">
        <h1 className="display-2">{title}</h1>
        <p className="lead mt-6 max-w-[42ch]">{message}</p>
        {children}
      </div>
    </SplitPage>
  );
}
