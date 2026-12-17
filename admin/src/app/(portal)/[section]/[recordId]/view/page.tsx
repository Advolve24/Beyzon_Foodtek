import EditorRoute, { type EditorRouteProps } from '@/components/editor-route';
export default function Page(props: EditorRouteProps) { return <EditorRoute {...props} edit readOnly />; }
