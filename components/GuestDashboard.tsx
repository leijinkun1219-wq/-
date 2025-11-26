import React, { useState, useEffect } from 'react';
import { Template, Submission } from '../types';
import * as StorageService from '../services/storageService';
import { Button } from './Button';
import { read, utils } from 'xlsx';

export const GuestDashboard: React.FC = () => {
  const [guestName, setGuestName] = useState('');
  const [hasName, setHasName] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  
  // Submission State
  const [uploadedData, setUploadedData] = useState<any[] | null>(null);
  const [uploadFileName, setUploadFileName] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const storedName = localStorage.getItem('current_guest_name');
    if (storedName) {
        setGuestName(storedName);
        setHasName(true);
    }
    loadTemplates();
  }, []);

  const loadTemplates = () => {
    setTemplates(StorageService.getTemplates().sort((a, b) => b.createdAt - a.createdAt));
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (guestName.trim()) {
      setHasName(true);
      localStorage.setItem('current_guest_name', guestName);
    }
  };

  const handleSelectTemplate = (t: Template) => {
    setSelectedTemplate(t);
    setUploadedData(null);
    setUploadFileName('');
    setHasSubmitted(false);
    setError('');
  };

  // Parse user uploaded Excel to JSON
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
          setError("请上传 .xlsx 或 .xls 文件");
          return;
      }

      setUploadFileName(file.name);
      setError('');

      const reader = new FileReader();
      reader.onload = (event) => {
          try {
              const data = event.target?.result;
              const workbook = read(data, { type: 'array' });
              const sheetName = workbook.SheetNames[0];
              const worksheet = workbook.Sheets[sheetName];
              // Parse to JSON objects
              const jsonData = utils.sheet_to_json(worksheet);
              setUploadedData(jsonData);
          } catch (err) {
              console.error(err);
              setError("文件解析失败，请确保文件格式正确");
          }
      };
      reader.readAsArrayBuffer(file);
  };

  const handleSubmit = () => {
    if (!selectedTemplate || !uploadedData) return;

    const submission: Submission = {
      id: crypto.randomUUID(),
      templateId: selectedTemplate.id,
      guestName: guestName,
      jsonData: uploadedData,
      submittedAt: Date.now()
    };

    StorageService.saveSubmission(submission);
    setHasSubmitted(true);
    
    setTimeout(() => {
        setSelectedTemplate(null);
        setHasSubmitted(false);
    }, 3000);
  };

  if (!hasName) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full">
          <h2 className="text-2xl font-bold mb-4 text-center text-gray-800">欢迎加入协作</h2>
          <p className="text-gray-500 text-center mb-6">为了方便管理员识别，请填写您的真实姓名</p>
          <form onSubmit={handleNameSubmit} className="space-y-4">
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="请输入您的姓名"
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
            <Button type="submit" className="w-full">进入系统</Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <header className="flex justify-between items-center mb-8 pb-4 border-b">
        <div>
           <h2 className="text-2xl font-bold text-gray-800">游客工作台</h2>
           <p className="text-gray-500">当前用户: <span className="font-bold text-blue-600">{guestName}</span></p>
        </div>
        <button 
            onClick={() => {
                localStorage.removeItem('current_guest_name');
                setHasName(false);
                setGuestName('');
            }}
            className="text-sm text-red-500 hover:text-red-700 underline"
        >
            更换姓名
        </button>
      </header>

      {!selectedTemplate ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {templates.length === 0 && (
                 <div className="col-span-full text-center py-12 text-gray-400 bg-white rounded-xl shadow">
                     暂无管理员发布的任务
                 </div>
            )}
            {templates.map(t => (
            <div 
                key={t.id} 
                className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-shadow cursor-pointer border border-transparent hover:border-blue-200"
                onClick={() => handleSelectTemplate(t)}
            >
                <h3 className="text-lg font-bold text-gray-800 mb-2">{t.title}</h3>
                <p className="text-gray-500 text-sm mb-4">{t.description}</p>
                <div className="flex justify-between items-center mt-4">
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Excel 协作任务</span>
                    <span className="text-blue-600 text-sm font-medium hover:underline">点击进入 &rarr;</span>
                </div>
            </div>
            ))}
        </div>
      ) : (
        <div className="bg-white p-6 rounded-xl shadow-lg animate-fade-in">
           {hasSubmitted ? (
               <div className="text-center py-12">
                   <div className="w-16 h-16 bg-green-100 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                       <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"></path></svg>
                   </div>
                   <h3 className="text-xl font-bold text-gray-800">文件上传成功！</h3>
                   <p className="text-gray-500 mt-2">您的表格已提交给管理员，系统将自动返回...</p>
               </div>
           ) : (
               <>
                <button 
                    onClick={() => setSelectedTemplate(null)}
                    className="mb-4 text-sm text-gray-500 hover:text-gray-800 flex items-center"
                >
                    &larr; 返回列表
                </button>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">{selectedTemplate.title}</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                    {/* Step 1: Download */}
                    <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 flex flex-col items-center text-center">
                        <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-3">
                            <span className="font-bold text-xl">1</span>
                        </div>
                        <h4 className="font-bold text-gray-800 mb-2">下载模板</h4>
                        <p className="text-sm text-gray-600 mb-4">请下载管理员提供的Excel模板到本地进行填写。</p>
                        
                        {selectedTemplate.fileData ? (
                            <a 
                                href={selectedTemplate.fileData} 
                                download={selectedTemplate.fileName}
                                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                            >
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                                下载: {selectedTemplate.fileName}
                            </a>
                        ) : (
                            <p className="text-red-500 text-sm">模板文件丢失</p>
                        )}
                    </div>

                    {/* Step 2: Upload */}
                    <div className="bg-green-50 p-6 rounded-xl border border-green-100 flex flex-col items-center text-center">
                        <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-3">
                            <span className="font-bold text-xl">2</span>
                        </div>
                        <h4 className="font-bold text-gray-800 mb-2">上传填写后的文件</h4>
                        <p className="text-sm text-gray-600 mb-4">填写完成后，请在此处上传您的Excel文件。</p>
                        
                        <div className="w-full relative">
                            <input 
                                type="file" 
                                id="guest-upload"
                                accept=".xlsx, .xls"
                                onChange={handleFileUpload}
                                className="hidden"
                            />
                            <label 
                                htmlFor="guest-upload" 
                                className={`block w-full border-2 border-dashed rounded-lg p-4 cursor-pointer transition-colors ${uploadedData ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-blue-400 hover:bg-white'}`}
                            >
                                {uploadFileName ? (
                                    <div className="text-green-700 font-medium break-all">
                                        已选择: {uploadFileName}
                                    </div>
                                ) : (
                                    <div className="text-gray-500">点击上传文件</div>
                                )}
                            </label>
                        </div>
                        {error && <p className="text-red-500 text-xs mt-2">{error}</p>}
                    </div>
                </div>

                <div className="flex justify-end gap-4 border-t pt-6">
                    <Button variant="secondary" onClick={() => setSelectedTemplate(null)}>取消</Button>
                    <Button 
                        onClick={handleSubmit} 
                        disabled={!uploadedData}
                        className={!uploadedData ? 'opacity-50 cursor-not-allowed' : ''}
                    >
                        确认提交
                    </Button>
                </div>
               </>
           )}
        </div>
      )}
    </div>
  );
};