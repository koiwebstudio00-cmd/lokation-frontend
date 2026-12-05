"use client";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {VaultActivitySheet} from "./vault-activity-sheet";
import {VaultBatchDialog,type VaultBatch} from "./vault-batch-dialog";
import {useVaultSelection} from "@/hooks/use-vault-selection";
import {useState,useTransition,useRef,useEffect,type ReactNode} from "react";
import Image from "next/image";
import Link from "next/link";
import {useRouter,useSearchParams} from "next/navigation";
import {History,Folder,FileText,ImageIcon,MoreVertical,Download,Info,Pencil,FolderInput,Users,Trash2,List,LayoutGrid,X,ChevronRight,Home,SlidersHorizontal} from "lucide-react";
import {type VaultFolder,type VaultUser,accessLabels,folderPath} from "@/lib/vault";
import {type VaultFile} from "./file-vault";
import {VaultItemEditor} from "./vault-item-editor";
import {VaultUpload} from "./vault-upload";
import {VaultSkeleton} from "./vault-skeleton";
import {deleteRentalDocument} from "@/actions/rental-documents";
import {dossierLabels} from "@/lib/rental-dossiers";
import {formatDate} from "@/lib/utils";
import {Button} from "@/components/ui/button";
import {VaultSearch} from "./vault-search";
import {loadVaultFiles,prepareVaultDownload} from "@/actions/vault";
import {Label} from "@/components/ui/label";
import {Skeleton} from "@/components/ui/skeleton";
import {Table,TableHeader,TableHead,TableBody,TableRow,TableCell} from "@/components/ui/table";
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem} from "@/components/ui/dropdown-menu";
import {ContextMenu,ContextMenuTrigger,ContextMenuContent,ContextMenuItem} from "@/components/ui/context-menu";
import {Sheet,SheetContent,SheetHeader,SheetTitle,SheetDescription} from "@/components/ui/sheet";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger} from "@/components/ui/dialog";

type Entry={kind:"folder";data:VaultFolder}|{kind:"file";data:VaultFile};
type Props={files:VaultFile[];folders:VaultFolder[];visibleFolders:VaultFolder[];users:VaultUser[];admin:boolean;community?:boolean;folderId:string;view:"list"|"grid";filters:Record<string,string>;total:number};
function sizeLabel(size:number){return size>=1048576?`${(size/1048576).toFixed(1)} MB`:`${(size/1024).toFixed(1)} KB`;}
function Thumbnail({file}:{file:VaultFile}){
 const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false);
 return <div className="relative flex h-40 items-center justify-center overflow-hidden rounded-lg bg-background/70">
 {file.mimeType.startsWith("image/")&&!failed?<>{!loaded&&<Skeleton className="absolute inset-0"/>}<Image src={`/api/documentos/${file.id}?preview=1`} alt={file.title} draggable={false} fill unoptimized sizes="280px" className="object-contain p-2" onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/></>:<div className="text-center text-muted-foreground"><FileText className="mx-auto size-12 text-primary/60"/><span className="mt-2 block text-xs">{failed?"Vista previa no disponible":file.mimeType.split("/")[1].toUpperCase()}</span></div>}
 </div>;
}
export function VaultBrowser({files,folders,visibleFolders,users,admin,community=false,folderId,view:initialView,filters,total}:Props){
 const urlParams=useSearchParams();
 const view=urlParams.get("view")==="grid"?"grid":urlParams.get("view")==="list"?"list":initialView;
 const trash=filters.state==="trash";
 const [activity,setActivity]=useState<{id?:string;name?:string}|null>(null);
 const activeFolders=folders.filter(f=>!f.deletedAt);
 const [batch,setBatch]=useState<VaultBatch|null>(null);
 const router=useRouter(),[pending,startTransition]=useTransition();
 const [editing,setEditing]=useState<Entry|null>(null),[detail,setDetail]=useState<Entry|null>(null),[deleting,setDeleting]=useState<VaultFile|null>(null),[deleteError,setDeleteError]=useState("");
 const [extra,setExtra]=useState<VaultFile[]>([]),[loadedPage,setLoadedPage]=useState(1),[loadingMore,setLoadingMore]=useState(false),[loadError,setLoadError]=useState(""),[hasMore,setHasMore]=useState(files.length<total);
 const loadGeneration=useRef(0);
 useEffect(()=>{loadGeneration.current++;return ()=>{loadGeneration.current++;};},[files]);
 const [previousFiles,setPreviousFiles]=useState(files);
 if(previousFiles!==files){setPreviousFiles(files);setExtra([]);setLoadedPage(1);setHasMore(files.length<total);setLoadError("");setLoadingMore(false);}
 async function loadMore(){if(loadingMore)return;const generation=loadGeneration.current;setLoadingMore(true);setLoadError("");try{const result=await loadVaultFiles(filters,folderId,loadedPage+1);if(generation!==loadGeneration.current)return;if(result.error){setLoadError(result.error);return;}setExtra(previous=>{const seen=new Set([...files,...previous].map(f=>f.id));return [...previous,...result.data.filter(f=>!seen.has(f.id))];});setLoadedPage(p=>p+1);setHasMore((loadedPage+1)*15<result.total);}catch{if(generation!==loadGeneration.current)return;setLoadError("No pudimos cargar más archivos. Intentá nuevamente.");}finally{if(generation===loadGeneration.current)setLoadingMore(false);}}
 const current=folders.find(f=>f.id===folderId),canWrite=!trash&&(admin||(community&&!folderId)||Boolean(current?.canEdit));
 const ancestors:VaultFolder[]=[];let cursor=current;const seen=new Set<string>();while(cursor&&!seen.has(cursor.id)){seen.add(cursor.id);ancestors.unshift(cursor);cursor=folders.find(f=>f.id===cursor?.parentId);}
 function navigate(changes:Record<string,string>){const next=new URLSearchParams({...filters,folder:folderId,view,...changes});for(const [k,v] of [...next])if(!v)next.delete(k);startTransition(()=>router.push(`/archivos?${next}`,{scroll:false}));}
 function open(entry:Entry){if(entry.kind==="folder"&&!entry.data.deletedAt)navigate({folder:entry.data.id,q:""});else setDetail(entry);}
 const entries:Entry[]=[...visibleFolders.map(data=>({kind:"folder" as const,data})),...[...files,...extra].filter((file,index,all)=>all.findIndex(f=>f.id===file.id)===index).map(data=>({kind:"file" as const,data}))];
 function batchFor(ids:string[],action:VaultBatch["action"],folderId?:string|null){return {ids:ids.filter(id=>entries.some(e=>e.kind==="file"&&e.data.id===id)),folderIds:ids.filter(id=>entries.some(e=>e.kind==="folder"&&e.data.id===id)),action,...(folderId!==undefined?{folderId}:{})};}
 const selection=useVaultSelection(entries.map(e=>({id:e.data.id,folder:e.kind==="folder"})),admin&&!trash,id=>{const entry=entries.find(e=>e.data.id===id);if(entry)open(entry);},(ids,folder)=>setBatch(batchFor(ids,"move",folder)),files);
 const {selected}=selection;
 const selectedEntries = entries.filter(entry => selected.includes(entry.data.id));
 const singleFile = selectedEntries.length === 1 && selectedEntries[0].kind === "file" ? selectedEntries[0].data : null;
 const [preparingDownload, startDownload] = useTransition();
 const [downloadError, setDownloadError] = useState("");
 function download(items: Entry[]) {
  if (!items.length || preparingDownload) return;
  setDownloadError("");
  startDownload(async () => {
   try {
    const ids = items.filter(item => item.kind === "file").map(item => item.data.id);
    const folderIds = items.filter(item => item.kind === "folder").map(item => item.data.id);
    const result = await prepareVaultDownload(ids, folderIds);
    if (result.url) window.location.assign(result.url);
    else setDownloadError(result.error ?? "No pudimos preparar la descarga.");
   } catch {
    setDownloadError("No pudimos preparar la descarga. Intentá nuevamente.");
   }
  });
 }
 function entryProps(entry:Entry){return {...selection.itemProps(entry.data.id),...(entry.kind==="folder"?selection.targetProps(entry.data.id):{})};}
 function actions(entry:Entry){
  if(entry.data.deletedAt)return [{label:"Restaurar",icon:FolderInput,run:()=>setBatch(batchFor([entry.data.id],"restore"))},{label:"Información",icon:Info,run:()=>setDetail(entry)},{label:"Actividad",icon:History,run:()=>setActivity({id:entry.data.id,name:name(entry)})}];
  const editable=admin||entry.data.canEdit;
  const result:{label:string;icon:typeof Info;run?:()=>void;href?:string;danger?:boolean;disabled?:boolean}[]=[{label:entry.kind==="folder"?"Abrir carpeta":"Ver archivo",icon:entry.kind==="folder"?Folder:FileText,run:()=>open(entry)}];
  if(entry.kind==="file")result.push({label:"Descargar",icon:Download,href:`/api/documentos/${entry.data.id}`});
  else result.push({label:"Descargar carpeta",icon:Download,run:()=>download([entry]),disabled:preparingDownload});
  if(editable)result.push({label:"Cambiar nombre",icon:Pencil,run:()=>setEditing(entry)});
  if(admin)result.push({label:"Mover a…",icon:FolderInput,run:()=>setEditing(entry)},{label:"Administrar acceso",icon:Users,run:()=>setEditing(entry)});
  result.push({label:"Información",icon:Info,run:()=>setDetail(entry)});
  if(admin)result.push({label:"Actividad",icon:History,run:()=>setActivity({id:entry.data.id,name:name(entry)})});
  if(admin&&entry.kind==="folder")result.push({label:"Enviar a la papelera",icon:Trash2,run:()=>setBatch(batchFor([entry.data.id],"trash")),danger:true});
  if(admin&&entry.kind==="file")result.push({label:"Enviar a la papelera",icon:Trash2,run:()=>{setDeleteError("");setDeleting(entry.data);},danger:true});
  return result;
 }
 function menu(entry:Entry){return <DropdownMenu><DropdownMenuTrigger asChild><Button data-vault-menu variant="ghost" size="icon" aria-label={`Acciones de ${entry.kind==="folder"?entry.data.name:entry.data.title}`}><MoreVertical className="size-4"/></Button></DropdownMenuTrigger><DropdownMenuContent data-vault-menu align="end">{actions(entry).map(action=><DropdownMenuItem key={action.label} asChild={Boolean(action.href)} onSelect={action.run} disabled={action.disabled} className={action.danger?"text-destructive":""}>{action.href?<a href={action.href}><action.icon className="size-4"/>{action.label}</a>:<><action.icon className="size-4"/>{action.label}</>}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>;}
 function context(entry:Entry,child:ReactNode){return <ContextMenu key={entry.data.id}><ContextMenuTrigger asChild>{child}</ContextMenuTrigger><ContextMenuContent data-vault-menu>{actions(entry).map(action=><ContextMenuItem key={action.label} asChild={Boolean(action.href)} onSelect={action.run} disabled={action.disabled} className={action.danger?"text-destructive":""}>{action.href?<a href={action.href}><action.icon/>{action.label}</a>:<><action.icon/>{action.label}</>}</ContextMenuItem>)}</ContextMenuContent></ContextMenu>;}
 function icon(entry:Entry){const Icon=entry.kind==="folder"?Folder:entry.data.mimeType.startsWith("image/")?ImageIcon:FileText;return <Icon className="size-5 shrink-0 text-primary" aria-hidden/>;}
 function name(entry:Entry){return entry.kind==="folder"?entry.data.name:entry.data.title;}
 const filterLabels:Record<string,string>={q:"Búsqueda",kind:"Tipo",accessMode:"Acceso",modified:"Modificado",visibility:"Portal",dossierKind:"Legajo"};
 const filterValues:Record<string,string>={...accessLabels,day:"Últimas 24 horas",week:"Últimos 7 días",month:"Últimos 30 días",...dossierLabels};
 const active=Object.entries(filterLabels).filter(([key])=>filters[key]);
 return <div className="mx-auto max-w-7xl space-y-5">
 <header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-2xl font-semibold">{trash?"Papelera":"Bóveda de archivos"}</h1><p className="mt-1 text-sm text-muted-foreground">Tu equipo, sus carpetas y documentos.</p></div>{canWrite&&<div className="flex gap-2">{!community&&<VaultItemEditor kind="folder" parentId={folderId||null} folders={activeFolders} users={users} admin={admin}/>}<VaultUpload folderId={folderId||undefined}/></div>}</header>
 {admin&&<div className="flex gap-2"><Button variant={trash?"outline":"secondary"} onClick={()=>navigate({state:"active",folder:"",q:""})}>Mi unidad</Button><Button variant={trash?"secondary":"outline"} onClick={()=>navigate({state:"trash",folder:"",q:""})}><Trash2 className="size-4"/>Papelera</Button><Button variant="outline" onClick={()=>setActivity({})}><History className="size-4"/>Actividad</Button></div>}
 <VaultSearch key={filters.q} query={filters.q||""} filters={filters} folders={folders.filter(f=>trash?Boolean(f.deletedAt):!f.deletedAt)} onSearch={q=>navigate({q})} onFile={file=>setDetail({kind:"file",data:file})} onFolder={folder=>open({kind:"folder",data:folder})}/>

 <div className="flex flex-wrap items-center justify-between gap-3"><nav aria-label="Ubicación" className="flex min-w-0 flex-wrap items-center gap-1 text-sm"><Button {...selection.targetProps(null)} variant="ghost" onClick={()=>navigate({folder:"",q:"",state:"active"})}><Home className="size-4"/>Mi unidad</Button>{ancestors.map(f=><span key={f.id} className="flex items-center"><ChevronRight className="size-4 text-muted-foreground"/><Button {...selection.targetProps(f.id)} variant="ghost" onClick={()=>navigate({folder:f.id,q:""})}>{f.name}</Button></span>)}</nav><Card aria-label="Vista de archivos" className="flex rounded-full p-0.5">{([{value:"list",label:"Vista de lista",Icon:List},{value:"grid",label:"Vista de tarjetas",Icon:LayoutGrid}] as const).map(({value,label,Icon})=><Button key={value} size="icon" variant={view===value?"secondary":"ghost"} aria-label={label} aria-pressed={view===value} className="rounded-full" onClick={()=>{document.cookie=`vault-view=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;const url=new URL(window.location.href);url.searchParams.set("view",value);window.history.replaceState(null,"",url);}}><Icon className="size-4"/></Button>)}</Card></div>
 <div className="flex flex-wrap items-center gap-2">
 <NativeSelect aria-label="Tipo" className="w-auto max-w-48" value={filters.kind||""} onChange={e=>navigate({kind:e.target.value})}><NativeSelectOption value="">Tipo</NativeSelectOption>{["contrato","comprobante","inventario","otro"].map(k=><NativeSelectOption key={k} value={k}>{k}</NativeSelectOption>)}</NativeSelect>
 <NativeSelect aria-label="Acceso" className="w-auto max-w-52" value={filters.accessMode||""} onChange={e=>navigate({accessMode:e.target.value})}><NativeSelectOption value="">Acceso</NativeSelectOption>{Object.entries(accessLabels).map(([k,v])=><NativeSelectOption key={k} value={k}>{v}</NativeSelectOption>)}</NativeSelect>
 <NativeSelect aria-label="Modificado" className="w-auto" value={filters.modified||""} onChange={e=>navigate({modified:e.target.value})}><NativeSelectOption value="">Modificado</NativeSelectOption><NativeSelectOption value="day">Últimas 24 horas</NativeSelectOption><NativeSelectOption value="week">Últimos 7 días</NativeSelectOption><NativeSelectOption value="month">Últimos 30 días</NativeSelectOption></NativeSelect>
 <Dialog><DialogTrigger asChild><Button variant="outline"><SlidersHorizontal className="size-4"/>Más filtros</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Filtros de documentación</DialogTitle><DialogDescription>Filtrá por publicación en portales o documentación de legajos.</DialogDescription></DialogHeader><Label htmlFor="vault-visibility">Visibilidad en portales</Label><NativeSelect id="vault-visibility" value={filters.visibility||""} onChange={e=>navigate({visibility:e.target.value})}><NativeSelectOption value="">Todas</NativeSelectOption>{["interna","inquilino","propietario","ambos"].map(k=><NativeSelectOption key={k}>{k}</NativeSelectOption>)}</NativeSelect><Label htmlFor="vault-dossier">Legajo</Label><NativeSelect id="vault-dossier" value={filters.dossierKind||""} onChange={e=>navigate({dossierKind:e.target.value})}><NativeSelectOption value="">Todos</NativeSelectOption>{Object.entries(dossierLabels).map(([k,v])=><NativeSelectOption key={k} value={k}>{v}</NativeSelectOption>)}</NativeSelect></DialogContent></Dialog>
 <NativeSelect aria-label="Ordenar por" className="ml-auto w-full sm:w-auto" value={`${filters.sort}:${filters.direction}`} onChange={e=>{const [sort,direction]=e.target.value.split(":");navigate({sort,direction});}}><NativeSelectOption value="name:asc">Nombre: A a Z</NativeSelectOption><NativeSelectOption value="name:desc">Nombre: Z a A</NativeSelectOption><NativeSelectOption value="modified:desc">Fecha: más recientes primero</NativeSelectOption><NativeSelectOption value="modified:asc">Fecha: más antiguos primero</NativeSelectOption><NativeSelectOption value="size:asc">Tamaño: menor a mayor</NativeSelectOption><NativeSelectOption value="size:desc">Tamaño: mayor a menor</NativeSelectOption></NativeSelect>
 </div>
 {active.length>0&&<div className="flex flex-wrap gap-2">{active.map(([key,label])=><Button key={key} variant="secondary" size="sm" className="rounded-full" onClick={()=>navigate({[key]:""})} aria-label={`Quitar filtro ${label}`}>{label}: {filterValues[filters[key]]??filters[key]}<X className="size-3"/></Button>)}<Button variant="ghost" size="sm" onClick={()=>navigate(Object.fromEntries(Object.keys(filterLabels).map(k=>[k,""])))}>Limpiar filtros</Button></div>}
 {filters.q&&<p className="text-xs text-muted-foreground">Búsqueda en todas las carpetas a las que tenés acceso.</p>}
 <div className="min-h-11">{selected.length>0&&<div role="toolbar" aria-label="Acciones de selección" className="flex flex-wrap items-center gap-2 rounded-lg bg-muted px-3 py-1"><Button variant="ghost" size="icon" aria-label="Cancelar selección" onClick={selection.clear}><X className="size-4"/></Button><span className="mr-3 text-sm">{selected.length} seleccionados</span>
 {!trash&&(singleFile
  ? <Button asChild size="sm" variant="ghost"><a href={`/api/documentos/${singleFile.id}`}><Download className="size-4"/>Descargar</a></Button>
  : <Button size="sm" variant="ghost" disabled={preparingDownload} onClick={()=>download(selectedEntries)}><Download className="size-4"/>Descargar</Button>)}
 {admin&&(trash?<Button size="sm" variant="ghost" onClick={()=>setBatch(batchFor(selected,"restore"))}>Restaurar</Button>:<><Button size="sm" variant="ghost" onClick={()=>setBatch(batchFor(selected,"move"))}><FolderInput className="size-4"/>Mover</Button>{<Button size="sm" variant="ghost" onClick={()=>setBatch(batchFor(selected,"trash"))}><Trash2 className="size-4"/>Papelera</Button>}</>)}</div>}</div>
 {preparingDownload&&<p role="status" className="text-sm text-muted-foreground">Preparando descarga…</p>}
 {downloadError&&<FieldError role="alert">{downloadError}</FieldError>}
 {trash&&<p className="text-sm text-muted-foreground">Las carpetas y sus archivos se eliminan definitivamente del almacenamiento a los 30 días de enviarlos a la papelera.</p>}
 {batch&&<VaultBatchDialog batch={batch} folders={activeFolders} onClose={()=>{setBatch(null);selection.clear();}}/>}
 <div {...selection.areaProps} aria-busy={pending} className="min-h-64 select-none pb-20">{selection.dragPreview&&<Card className="pointer-events-none fixed z-50 bg-popover px-3 py-2 text-sm shadow-lg" style={{left:selection.dragPreview.x,top:selection.dragPreview.y}}>{selection.dragPreview.count} elementos</Card>}{selection.box&&<div aria-hidden className="pointer-events-none fixed z-40 border border-primary bg-primary/15" style={selection.box}/>}{pending?<VaultSkeleton view={view}/>:!entries.length?<Card className="border-dashed py-16 text-center"><Folder className="mx-auto mb-3 size-10 text-muted-foreground"/><p className="font-medium">No hay archivos o carpetas para mostrar</p><p className="mt-1 text-sm text-muted-foreground">Probá otros filtros o agregá contenido si tenés permiso.</p></Card>:view==="grid"?<div className="space-y-6">{(["folder","file"] as const).map(kind=><div key={kind} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{entries.filter(entry=>entry.kind===kind).map(entry=>context(entry,<article {...entryProps(entry)} className={`min-w-0 rounded-xl border p-2 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring ${selected.includes(entry.data.id)?"border-primary bg-primary/15":"bg-muted/30 hover:bg-muted/60"} ${selection.dropTarget===entry.data.id?"ring-2 ring-primary":""}`}><div className="flex items-center gap-2"><Button type="button" variant="ghost" onClick={e=>{if(e.detail===0)open(entry);}} className="flex h-auto min-w-0 flex-1 justify-start items-center gap-2 rounded-md p-2 text-left focus-visible:outline focus-visible:outline-primary">{icon(entry)}<span className="truncate text-sm font-medium" title={name(entry)}>{name(entry)}</span></Button>{menu(entry)}</div>{entry.kind==="file"&&<><Button type="button" variant="ghost" aria-label={`Ver ${name(entry)}`} className="block h-auto w-full p-0 rounded-lg focus-visible:outline focus-visible:outline-primary" onClick={e=>{if(e.detail===0)open(entry);}}>{!trash?<Thumbnail file={entry.data}/>:<div className="flex h-40 items-center justify-center text-muted-foreground"><Trash2 className="size-10"/></div>}</Button><p className="px-2 pt-2 text-xs text-muted-foreground">{sizeLabel(entry.data.size)} · {formatDate(entry.data.updatedAt??entry.data.createdAt)}</p></>}</article>))}</div>)}</div>:<Table><TableHeader><TableRow><TableHead>Nombre</TableHead><TableHead className="hidden sm:table-cell">Modificado</TableHead><TableHead className="hidden md:table-cell">Tamaño</TableHead><TableHead><span className="sr-only">Acciones</span></TableHead></TableRow></TableHeader><TableBody>{entries.map(entry=>context(entry,<TableRow {...entryProps(entry)} className={`${selected.includes(entry.data.id)?"bg-primary/15 hover:bg-primary/20":""} ${selection.dropTarget===entry.data.id?"ring-2 ring-inset ring-primary":""}`}><TableCell className="max-w-0 w-full"><div className="flex items-center gap-3"><Button type="button" variant="ghost" className="flex h-auto max-w-full items-center gap-3 rounded px-0 py-2 text-left font-medium focus-visible:outline focus-visible:outline-primary" onClick={e=>{if(e.detail===0)open(entry);}}>{icon(entry)}<span className="truncate" title={name(entry)}>{name(entry)}</span>{entry.data.accessMode!=="admin"&&<Users className="size-3.5 shrink-0 text-muted-foreground" aria-label="Acceso compartido o heredado"/>}</Button></div></TableCell><TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">{entry.data.updatedAt?formatDate(entry.data.updatedAt):"—"}</TableCell><TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">{entry.kind==="file"?sizeLabel(entry.data.size):"—"}</TableCell><TableCell>{menu(entry)}</TableCell></TableRow>))}</TableBody></Table>}</div>
 {loadError&&<FieldError role="alert" className="text-center text-sm text-destructive">{loadError}</FieldError>}
 {hasMore&&<div className="flex justify-center py-4"><Button variant="outline" disabled={loadingMore||pending} onClick={loadMore}>{loadingMore?"Cargando…":"Cargar más"}</Button></div>}

 {activity&&<VaultActivitySheet entity={activity} onClose={()=>setActivity(null)}/>}
 {editing&&<VaultItemEditor open onOpenChange={open=>{if(!open)setEditing(null);}} kind={editing.kind} item={editing.kind==="folder"?editing.data:{id:editing.data.id,name:editing.data.title,parentId:editing.data.folderId??null,accessMode:editing.data.accessMode??"admin",teamPermission:editing.data.teamPermission??"read",grants:editing.data.grants??[]}} folders={activeFolders} users={users} admin={admin}/>}
 <Sheet open={Boolean(detail)} onOpenChange={open=>{if(!open)setDetail(null);}}><SheetContent className="overflow-y-auto sm:max-w-lg">{detail&&<><SheetHeader><SheetTitle className="break-words">{name(detail)}</SheetTitle><SheetDescription>{detail.kind==="folder"?"Información de la carpeta":"Información del archivo"}</SheetDescription></SheetHeader><div className="space-y-5 p-4">{detail.kind==="file"&&!detail.data.deletedAt&&<Thumbnail file={detail.data}/>}<dl className="space-y-4 text-sm">{Object.entries({Ubicación:detail.kind==="folder"?folderPath(detail.data,folders):folders.find(f=>f.id===detail.data.folderId)?folderPath(folders.find(f=>f.id===detail.data.folderId)!,folders):"Mi unidad",Acceso:community&&detail.kind==="file"&&detail.data.canEdit?"Propio (vos y administradores)":accessLabels[detail.data.accessMode??"admin"],Modificado:detail.data.updatedAt?formatDate(detail.data.updatedAt):"—",...(detail.kind==="file"?{Tamaño:sizeLabel(detail.data.size),"Nombre original":detail.data.originalName??"—",Propiedad:detail.data.contract?.property.titulo??"Independiente",Propietario:detail.data.contract?.owner.nombre??"—",Inquilino:detail.data.contract?.tenantPerson.nombre??"—",Legajo:detail.data.person?.nombre??"—","Visibilidad en portales":detail.data.visibility}:{})}).map(([label,value])=><div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>)}</dl>{detail.kind==="file"&&!detail.data.deletedAt&&<Button asChild><a href={`/api/documentos/${detail.data.id}`}><Download className="size-4"/>Descargar</a></Button>}{detail.kind==="file"&&admin&&detail.data.contractId&&<Button asChild variant="outline"><Link href={`/alquileres/contratos/${detail.data.contractId}`}>Abrir contrato</Link></Button>}</div></>}</SheetContent></Sheet>
 <Dialog open={Boolean(deleting)} onOpenChange={open=>{if(!open&&!pending)setDeleting(null);}}><DialogContent><DialogHeader><DialogTitle>Enviar a la papelera</DialogTitle><DialogDescription>El archivo dejará de estar disponible en contratos y portales. Podés restaurarlo durante 30 días conservando sus vínculos y permisos. Luego se elimina definitivamente.</DialogDescription></DialogHeader>{deleteError&&<FieldError role="alert" className="text-destructive">{deleteError}</FieldError>}<div className="flex justify-end gap-2"><Button variant="outline" disabled={pending} onClick={()=>setDeleting(null)}>Cancelar</Button><Button variant="destructive" disabled={pending} onClick={()=>{if(!deleting)return;const file=deleting;startTransition(async()=>{const result=await deleteRentalDocument(file.contractId,file.id,{});if(result.error)setDeleteError(result.error);else{setDeleting(null);router.refresh();}});}}>Enviar a la papelera</Button></div></DialogContent></Dialog>
 </div>;
}
