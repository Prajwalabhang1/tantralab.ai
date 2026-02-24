/**
 * Parameter Inference Component
 * Adds AI sparkle buttons to auto-fill parameters
 */

import { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { useAI } from '../../hooks/useAI';
import { toast } from 'sonner';

interface ParameterInferenceProps {
    nodeType: string;
    parameterName: string;
    context: any;
    onInferred: (value: any) => void;
}

export function ParameterInferenceButton({
    nodeType,
    parameterName,
    context,
    onInferred
}: ParameterInferenceProps) {
    const { inferParameters } = useAI();
    const [isInferring, setIsInferring] = useState(false);

    const handleInfer = async () => {
        setIsInferring(true);
        try {
            const result = await inferParameters(nodeType, context);
            if (result && result[parameterName]) {
                onInferred(result[parameterName]);
            } else {
                toast.info('No suggestion available for this parameter');
            }
        } catch (error) {
            // Error already handled in hook
        } finally {
            setIsInferring(false);
        }
    };

    return (
        <button
            onClick={handleInfer}
            disabled={isInferring}
            className="group p-1.5 hover:bg-purple-50 rounded transition-colors disabled:opacity-50"
            title="AI auto-fill"
        >
            {isInferring ? (
                <Loader2 className="w-4 h-4 text-purple-500 animate-spin" />
            ) : (
                <Sparkles className="w-4 h-4 text-purple-500 group-hover:text-purple-600" />
            )}
        </button>
    );
}

/**
 * Wrapper for parameter input with AI inference
 */
interface AIParameterInputProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    nodeType: string;
    parameterName: string;
    context: any;
    placeholder?: string;
    type?: string;
}

export function AIParameterInput({
    label,
    value,
    onChange,
    nodeType,
    parameterName,
    context,
    placeholder,
    type = 'text'
}: AIParameterInputProps) {
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">
                    {label}
                </label>
                <ParameterInferenceButton
                    nodeType={nodeType}
                    parameterName={parameterName}
                    context={context}
                    onInferred={onChange}
                />
            </div>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            />
        </div>
    );
}
