import {
  BookOpen,
  Upload,
  Image as ImageIcon,
  X,
  Trash2 as Trash,
  Save,
  Download,
  Clipboard,
  Search,
  RotateCcw,
  Sun,
  Moon,
  FileText,
  Check,
  Languages,
  Plus,
  Edit2
} from 'lucide-react';

export interface IconProps {
  size?: number;
  className?: string;
}

export const Icons = {
  BookOpen: ({ size = 24, className = "" }: IconProps) => <BookOpen size={size} className={className} />,
  Upload: ({ size = 24, className = "" }: IconProps) => <Upload size={size} className={className} />,
  ImageIcon: ({ size = 24, className = "" }: IconProps) => <ImageIcon size={size} className={className} />,
  X: ({ size = 24, className = "" }: IconProps) => <X size={size} className={className} />,
  Trash: ({ size = 24, className = "" }: IconProps) => <Trash size={size} className={className} />,
  Save: ({ size = 24, className = "" }: IconProps) => <Save size={size} className={className} />,
  Download: ({ size = 24, className = "" }: IconProps) => <Download size={size} className={className} />,
  Clipboard: ({ size = 24, className = "" }: IconProps) => <Clipboard size={size} className={className} />,
  Search: ({ size = 24, className = "" }: IconProps) => <Search size={size} className={className} />,
  RotateCcw: ({ size = 24, className = "" }: IconProps) => <RotateCcw size={size} className={className} />,
  Sun: ({ size = 24, className = "" }: IconProps) => <Sun size={size} className={className} />,
  Moon: ({ size = 24, className = "" }: IconProps) => <Moon size={size} className={className} />,
  FileText: ({ size = 24, className = "" }: IconProps) => <FileText size={size} className={className} />,
  Check: ({ size = 24, className = "" }: IconProps) => <Check size={size} className={className} />,
  Languages: ({ size = 24, className = "" }: IconProps) => <Languages size={size} className={className} />,
  Plus: ({ size = 24, className = "" }: IconProps) => <Plus size={size} className={className} />,
  Edit: ({ size = 24, className = "" }: IconProps) => <Edit2 size={size} className={className} />,
};