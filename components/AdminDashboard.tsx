import React, { useState, useEffect } from 'react';
import { Template, Submission, MergedResult } from '../types';
import * as StorageService from '../services/storageService';
import * as GeminiService from '../services/geminiService';
import { Button } from './Button';
import { read, utils, writeFile } from 'xlsx';

export const AdminDashboard: React.FC = () => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [activeTab, setActiveTab] = useState<'create' | 'view'>('view');
  
  // Create Template State
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [fileData, setFileData] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [fileError, setFileError] = useState('');

  // View State
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [currentSubmissions, setCurrentSubmissions] = useState<Submission[]>([]);
  const [mergedResult, setMergedResult] = useState<MergedResult | undefined>(undefined);
  const [isMerging, setIsMerging] = useState(false);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = () => {
    setTemplates(StorageService.getTemplates().sort((a, b) => b.createdAt - a.createdAt));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileError("");
    setFileName(file.name);

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        setFileError("请上传 .xlsx 或 .xls 格式的表格文件");
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        const result = event.target?.result as string;
        setFileData(result);
    };
    reader.onerror = () => setFileError("文件读取失败");
    reader.readAsDataURL(file);
  };

  const createTemplate = () => {
    if (!newTitle.trim() || !fileData) return;

    const newTemplate: Template = {
      id: crypto.randomUUID(),
      title: newTitle,
      description: newDesc || "请下载表格，填写后上传。",
      fileData: fileData,
      fileName: fileName,
      createdAt: Date.now()
    };

    StorageService.saveTemplate(newTemplate);
    setNewTitle('');
    setNewDesc('');
    setFileData('');
    setFileName('');
    loadTemplates();
    setActiveTab('view');
  };

  const selectTemplate = (template: Template) => {
    setSelectedTemplate(template);
    setCurrentSubmissions(StorageService.getSubmissionsByTemplateId(template.id));
    setMergedResult(StorageService.getMergedResult(template.id));
  };

  const getTemplateHeaders = (template: Template): string[] => {
    if (!template.fileData) return [];
    try {
        const parts = template.fileData.split(',');
        const base64 = parts.length > 1 ? parts[1] : parts[0];
        const workbook = read(base64, { type: 'base64' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = utils.sheet_to_json(sheet, { header: 1 }); // Header: 1 returns array of arrays
        if (json && json.length > 0) {
            return json[0] as string[];
        }
    } catch (e) {
        console.error("Failed to parse headers", e);
    }
    return [];
  };

  const handleMerge = async () => {
    if (!selectedTemplate) return;
    setIsMerging(true);
    try {
      // 1. Get headers from the original template to guide the AI
      const headers = getTemplateHeaders(selectedTemplate);

      // 2. AI Merge
      const resultJsonString = await GeminiService.mergeExcelSubmissions(
          selectedTemplate, 
          currentSubmissions,
          headers
      );
      
      try {
        JSON.parse(resultJsonString);
      } catch (e) {
        throw new Error("AI生成的格式有误，无法转换为表格。");
      }

      const result: MergedResult = {
        templateId: selectedTemplate.id,
        content: resultJsonString,
        generatedAt: Date.now()
      };
      StorageService.saveMergedResult(result);
      setMergedResult(result);
    } catch (err) {
      alert("合并失败: " + (err as Error).message);
    } finally {
      setIsMerging(false);
    }
  };

  const handleDownloadMerged = () => {
    if (!selectedTemplate || !mergedResult) return;
    try {
        // 1. Parse merged data
        const mergedDataArray: any[] = JSON.parse(mergedResult.content);

        // 2. Load ORIGINAL workbook
        const parts = selectedTemplate.fileData!.split(',');
        const base64 = parts.length > 1 ? parts[1] : parts[0];
        const workbook = read(base64, { type: 'base64' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // 3. Get existing headers to map the new data correctly
        const existingHeaders = (utils.sheet_to_json(worksheet, { header: 1 })[0] as string[]) || [];

        // 4. Convert AI objects to Array of Arrays based on column order
        // This ensures "Name" goes to "Name" column even if JSON is disordered
        const rowsToAdd = mergedDataArray.map(item => {
            const row: any[] = [];
            // Map known headers
            existingHeaders.forEach(header => {
                row.push(item[header] || ""); 
            });
            // Handle "提交人" or other extra columns added by AI
            // If "提交人" is not in existing headers, append it to the end
            Object.keys(item).forEach(key => {
                if (!existingHeaders.includes(key)) {
                    // For simplicity, we just append extra keys at the end of the row
                    // In a perfect world we might want to add a header for them, but
                    // to preserve template structure we just append data values.
                    row.push(item[key]);
                }
            });
            return row;
        });

        // 5. Append data to the existing sheet
        // origin: -1 means append to the end of the sheet's data range
        utils.sheet_add_aoa(worksheet, rowsToAdd, { origin: -1 });

        // 6. Download
        writeFile(workbook, `合并结果_${selectedTemplate.title}.xlsx`);
    } catch (e) {
        console.error(e);
        alert("导出失败，数据格式错误");
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <header className="mb-8 flex justify-between items-center border-b pb-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">管理员控制台</h2>
          <p className="text-gray-500">发布表格模板，收集并合并游客上传的Excel文件</p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant={activeTab === 'view' ? 'primary' : 'secondary'} 
            onClick={() => setActiveTab('view')}
          >
            查看进度
          </Button>
          <Button 
            variant={activeTab === 'create' ? 'primary' : 'secondary'} 
            onClick={() => setActiveTab('create')}
          >
            发布新模板
          </Button>
        </div>
      </header>

      {activeTab === 'create' && (
        <div className="bg-white p-6 rounded-xl shadow-md max-w-2xl mx-auto animate-fade-in">
          <h3 className="text-xl font-semibold mb-4">发布表格任务</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">任务标题</label>
              <input 
                type="text" 
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                placeholder="例如：2024员工信息收集"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                上传模板表格 (.xlsx)
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:bg-gray-50 transition-colors">
                  <input 
                    type="file" 
                    id="template-upload"
                    accept=".xlsx, .xls"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <label htmlFor="template-upload" className="cursor-pointer">
                      <div className="text-blue-600 font-medium text-lg mb-1">点击上传 .xlsx 文件</div>
                      <div className="text-gray-400 text-sm">
                          {fileName || "供游客下载填写的空白模板"}
                      </div>
                  </label>
              </div>
              {fileError && <p className="text-red-500 text-xs mt-1">{fileError}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">填写说明 (可选)</label>
              <textarea 
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                rows={4}
                className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500"
                placeholder="给游客的简短说明..."
              ></textarea>
            </div>

            <Button onClick={createTemplate} disabled={!newTitle || !fileData} className="w-full">
              发布任务
            </Button>
          </div>
        </div>
      )}

      {activeTab === 'view' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Sidebar List */}
          <div className="col-span-1 bg-white p-4 rounded-xl shadow-md h-fit">
            <h3 className="font-semibold text-gray-700 mb-4">任务列表</h3>
            {templates.length === 0 ? (
              <p className="text-gray-400 text-sm">暂无任务模板</p>
            ) : (
              <ul className="space-y-2">
                {templates.map(t => (
                  <li 
                    key={t.id}
                    onClick={() => selectTemplate(t)}
                    className={`p-3 rounded cursor-pointer transition-colors ${selectedTemplate?.id === t.id ? 'bg-blue-50 border-l-4 border-blue-500 text-blue-700' : 'hover:bg-gray-50 border-l-4 border-transparent'}`}
                  >
                    <div className="font-medium">{t.title}</div>
                    <div className="text-xs text-gray-400 mt-1">{new Date(t.createdAt).toLocaleDateString()}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Main Content Area */}
          <div className="col-span-1 md:col-span-2 space-y-6">
            {selectedTemplate ? (
              <>
                <div className="bg-white p-6 rounded-xl shadow-md">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                        <h3 className="text-xl font-bold text-gray-800">{selectedTemplate.title}</h3>
                        <p className="text-sm text-gray-500 mt-1">ID: {selectedTemplate.id}</p>
                    </div>
                    <div className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded">
                        已提交: {currentSubmissions.length} 人
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 p-3 rounded border text-sm text-gray-600 mb-6 flex items-center justify-between">
                     <span>原始模板: {selectedTemplate.fileName}</span>
                     {/* Allow admin to redownload their own template if needed */}
                     <a href={selectedTemplate.fileData} download={selectedTemplate.fileName} className="text-blue-600 hover:underline">下载查看</a>
                  </div>

                  <div className="mb-6">
                    <h4 className="font-semibold text-gray-700 mb-3">游客提交的文件</h4>
                    {currentSubmissions.length === 0 ? (
                         <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-lg border border-dashed">
                             等待游客上传数据...
                         </div>
                    ) : (
                        <div className="space-y-3 max-h-60 overflow-y-auto">
                            {currentSubmissions.map(sub => (
                                <div key={sub.id} className="p-3 bg-white border rounded hover:shadow-sm flex justify-between items-center">
                                    <div>
                                        <div className="font-bold text-gray-700 text-sm">{sub.guestName}</div>
                                        <div className="text-xs text-gray-400">{new Date(sub.submittedAt).toLocaleString()}</div>
                                    </div>
                                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">已解析</span>
                                </div>
                            ))}
                        </div>
                    )}
                  </div>

                  <div className="border-t pt-6">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="font-semibold text-gray-800">AI 智能合并处理</h4>
                        {mergedResult && (
                             <span className="text-xs text-green-600 font-medium">
                                 处理完成: {new Date(mergedResult.generatedAt).toLocaleString()}
                             </span>
                        )}
                    </div>
                    
                    <div className="flex gap-4 mb-4">
                        <Button 
                            onClick={handleMerge} 
                            isLoading={isMerging}
                            disabled={currentSubmissions.length === 0}
                            className="flex-1"
                        >
                            {mergedResult ? '重新合并所有数据' : '一键合并生成总表'}
                        </Button>
                        {mergedResult && (
                            <Button variant="outline" onClick={handleDownloadMerged} className="flex-1">
                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                                下载合并后的表格
                            </Button>
                        )}
                    </div>

                    {mergedResult && (
                        <div className="bg-green-50 p-4 rounded border border-green-200">
                            <p className="text-sm text-green-800 flex items-center">
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                                数据已成功合并！点击下载将自动把新数据追加到原始模板中。
                            </p>
                        </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 bg-white rounded-xl shadow-md p-10 min-h-[400px]">
                <p>请在左侧选择一个任务查看详情</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};