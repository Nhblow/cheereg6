                            readEntries(entries);
                        });
                    }
                }
                
                const reader = entry.createReader();
                reader.readEntries(readEntries, error => {
                    reject(error);
                });
            });
        }
        
        // 处理文件夹中的文件（分类视频、icon、image）
        function processFolderFiles(folderName, files, callback) {
            const result = {
                isValid: false,
                videoFile: null,
                iconFile: null,
                imageFile: null,
                error: ''
            };
            
            // 分类文件
            files.forEach(file => {
                if (isVideoFile(file)) {
                    if (!result.videoFile) {
                        result.videoFile = file;
                    }
                } else if (file.name.toLowerCase().endsWith('.png')) {
                    if (file.name.toLowerCase().includes('icon')) {
                        result.iconFile = file;
                    } else {
                        result.imageFile = file;
                    }
                }
            });
            
            // 验证文件完整性
            if (!result.videoFile) {
                result.error = '未找到视频文件（支持MP4、WebM、MOV等格式）';
                callback(result);
                return;
            }
            
            if (!result.iconFile) {
                result.error = '未找到含"icon"字样的PNG图片';
                callback(result);
                return;
            }
            
            if (!result.imageFile) {
                result.error = '未找到普通PNG图片（非icon）';
                callback(result);
                return;
            }
            
            result.isValid = true;
            callback(result);
        }
        
        // 从文件夹创建任务
        function createNewTaskFromFolder(folderData, folderName) {
            const taskId = `task-${taskIdCounter++}`;
            const task = {
                id: taskId,
                name: folderName,
                status: 'pending', // pending, processing, completed, failed
                progress: 0,
                files: {
                    video: folderData.videoFile,
                    icon: folderData.iconFile,
                    image: folderData.imageFile
                },
                zipBlob: null // 存储生成的ZIP文件
            };
            
            tasks.push(task);
            updateTasksUI();
            processTask(task);
        }
        
        // 处理拖放的文件（非文件夹）
        function handleDropFiles(files) {
            if (files.length === 0) return;
            
            // 按类型分类文件
            const videoFiles = Array.from(files).filter(file => isVideoFile(file));
            const pngFiles = Array.from(files).filter(file => file.name.toLowerCase().endsWith('.png'));
            const iconFiles = pngFiles.filter(file => file.name.toLowerCase().includes('icon'));
            const imageFiles = pngFiles.filter(file => !file.name.toLowerCase().includes('icon'));
            
            // 验证文件组合（至少1个视频 + 1个icon + 1个普通PNG）
            if (videoFiles.length === 0) {
                alert('未检测到视频文件（支持MP4、WebM、MOV等格式）');
                return;
            }
            
            if (iconFiles.length === 0) {
                alert('未找到含"icon"字样的PNG图片');
                return;
            }
            
            if (imageFiles.length === 0) {
                alert('未找到普通PNG图片（文件名不含"icon"）');
                return;
            }
            
            // 取第一个有效组合创建任务（若有多个文件，可扩展为批量创建）
            const baseName = videoFiles[0].name.replace(/\.[^/.]+$/, ""); // 视频文件名（不含后缀）
            const taskId = `task-${taskIdCounter++}`;
            const task = {
                id: taskId,
                name: baseName,
                status: 'pending',
                progress: 0,
                files: {
                    video: videoFiles[0],
                    icon: iconFiles[0],
                    image: imageFiles[0]
                },
                zipBlob: null
            };
            
            // 添加到选中列表（3秒后自动移除）
            const fileItem = {
                id: `file-${taskId}`,
                name: `${baseName}（文件组合）`,
                type: 'file-group',
                status: 'valid'
            };
            selectedItems.push(fileItem);
            updateSelectedItemsUI();
            
            setTimeout(() => {
                selectedItems = selectedItems.filter(i => i.id !== fileItem.id);
                updateSelectedItemsUI();
            }, 3000);
            
            // 添加任务并处理
            tasks.push(task);
            updateTasksUI();
            processTask(task);
        }
        
        // 处理文件夹选择输入
        function handleFolderInputChange(e) {
            const folders = e.target.files;
            if (folders.length === 0) return;
            
            Array.from(folders).forEach((folder, index) => {
                const folderItem = {
                    id: `folder-input-${Date.now()}-${index}`,
                    name: folder.name,
                    type: 'folder',
                    status: 'processing'
                };
                
                selectedItems.push(folderItem);
                updateSelectedItemsUI();
                
                // 模拟读取文件夹（实际浏览器限制，本地文件模式下可能无法读取内容）
                setTimeout(() => {
                    const itemIndex = selectedItems.findIndex(i => i.id === folderItem.id);
                    if (itemIndex !== -1) {
                        selectedItems[itemIndex].status = 'invalid';
                        selectedItems[itemIndex].error = '浏览器限制：通过文件夹选择器无法读取内容，请直接拖放文件组合';
                        updateSelectedItemsUI();
                    }
                }, 1000);
            });
        }
        
        // 处理文件选择输入
        function handleFileInputChange(e) {
            handleDropFiles(e.target.files);
        }
        
        // 点击拖放区域触发文件选择
        function handleDropAreaClick() {
            // 本地模式下优先选择文件（文件夹选择有浏览器限制）
            if (isLocalMode) {
                fileInput.click();
            } else {
                // 非本地模式可选择文件夹或文件（此处简化为选择文件，如需文件夹可扩展）
                fileInput.click();
            }
        }
        
        // 清除选中的项目
        function clearSelectedItems() {
            selectedItems = [];
            updateSelectedItemsUI();
        }
        
        // 更新选中项目的UI
        function updateSelectedItemsUI() {
            if (selectedItems.length === 0) {
                itemsInfo.classList.add('hidden');
                return;
            }
            
            itemsInfo.classList.remove('hidden');
            selectedItemsList.innerHTML = '';
            
            selectedItems.forEach(item => {
                const itemEl = document.createElement('div');
                itemEl.className = `file-info-item p-2 rounded flex justify-between items-center ${
                    item.status === 'invalid' ? 'text-red-400' : 'text-gray-300'
                }`;
                
                let icon = '';
                if (item.type === 'folder') icon = '<i class="fa fa-folder mr-2"></i>';
                if (item.type === 'file-group') icon = '<i class="fa fa-files-o mr-2"></i>';
                
                let statusText = '';
                if (item.status === 'processing') statusText = '<span class="text-yellow-400 text-xs">(处理中...)</span>';
                if (item.status === 'valid') statusText = '<span class="text-green-400 text-xs">(有效)</span>';
                if (item.status === 'invalid') statusText = `<span class="text-red-400 text-xs">(${item.error})</span>`;
                
                itemEl.innerHTML = `
                    <div class="flex items-center">
                        ${icon}
                        <span>${item.name}</span>
                    </div>
                    ${statusText}
                `;
                
                selectedItemsList.appendChild(itemEl);
            });
        }
        
        // 处理任务（生成JSON + 打包ZIP）
        async function processTask(task) {
            try {
                task.status = 'processing';
                task.progress = 20;
                updateTasksUI();
                
                // 1. 获取视频时长
                const videoDuration = await getVideoDuration(task.files.video);
                task.progress = 40;
                updateTasksUI();
                
                // 2. 生成Android和iOS的JSON配置
                const androidJson = generateJsonConfig(task, videoDuration, 'android');
                const iosJson = generateJsonConfig(task, videoDuration, 'ios');
                task.progress = 60;
                updateTasksUI();
                
                // 3. 打包ZIP文件
                const zipBlob = await createZipFile(task, androidJson, iosJson);
                task.zipBlob = zipBlob;
                task.status = 'completed';
                task.progress = 100;
                updateTasksUI();
                
                // 检查是否可启用批量下载
                updateBatchButtonsStatus();
            } catch (error) {
                console.error('任务处理失败:', error);
                task.status = 'failed';
                task.error = error.message;
                updateTasksUI();
            }
        }
        
        // 获取视频时长
        function getVideoDuration(videoFile) {
            return new Promise((resolve, reject) => {
                const video = document.createElement('video');
                video.preload = 'metadata';
                
                video.onloadedmetadata = () => {
                    URL.revokeObjectURL(video.src);
                    let duration = video.duration;
                    // 时长规则：大于整数0.1秒时加1秒（如8.10秒→9秒）
                    if (duration > Math.floor(duration) + 0.1) {
                        duration = Math.floor(duration) + 1;
                    } else {
                        duration = Math.ceil(duration);
                    }
                    resolve(Math.ceil(duration)); // 确保为整数
                };
                
                video.onerror = () => {
                    reject(new Error('无法读取视频时长，请检查视频文件是否损坏'));
                };
                
                const videoUrl = URL.createObjectURL(videoFile);
                video.src = videoUrl;
            });
        }
        
        // 生成JSON配置
        function generateJsonConfig(task, duration, platform) {
            const template = platform === 'android' ? JSON.parse(JSON.stringify(androidTemplate)) : JSON.parse(JSON.stringify(iosTemplate));
            const videoName = task.files.video.name;
            const iconName = task.files.icon.name;
            const imageName = task.files.image.name;
            
            // 设置时长
            template.duration = duration;
            template.animation_list[0].animations[0].duration = duration;
            
            // 设置文件名（座驾模式和礼物模式区分）
            if (isVehicleMode) {
                template.animation_list[0].name = videoName;
            } else {
                template.animation_list[0].name = videoName;
            }
            
            return JSON.stringify(template, null, 2);
        }
        
        // 创建ZIP文件（使用JSZip）
        function createZipFile(task, androidJson, iosJson) {
            return new Promise((resolve, reject) => {
                const zip = new JSZip();
                
                // 添加视频、icon、image文件
                zip.file(task.files.video.name, task.files.video);
                zip.file(task.files.icon.name, task.files.icon);
                zip.file(task.files.image.name, task.files.image);
                
                // 添加JSON文件（按平台区分）
                zip.file('android.json', androidJson);
                zip.file('ios.json', iosJson);
                
                // 生成ZIP文件名（座驾模式和礼物模式区分）
                let zipFileName = '';
                if (isVehicleMode) {
                    zipFileName = `${task.name}.zip`;
                } else {
                    zipFileName = `${task.name}_Music.zip`;
                }
                
                // 生成ZIP Blob
                zip.generateAsync({
                    type: 'blob',
                    compression: 'STORE' // 视频文件压缩效果差，用STORE更快
                }).then(blob => {
                    blob.name = zipFileName; // 给Blob添加文件名
                    resolve(blob);
                }).catch(error => {
                    reject(new Error(`ZIP打包失败: ${error.message}`));
                });
            });
        }
        
        // 更新任务UI
        function updateTasksUI() {
            if (tasks.length === 0) {
                noTasksMessage.classList.remove('hidden');
                tasksContainer.innerHTML = '';
                updateBatchButtonsStatus();
                return;
            }
            
            noTasksMessage.classList.add('hidden');
            tasksContainer.innerHTML = '';
            
            tasks.forEach(task => {
                const taskEl = document.createElement('div');
                taskEl.className = `task-item p-4 rounded-xl bg-dark border border-gray-800 ${
                    isVehicleMode ? 'task-item-vehicle' : ''
                }`;
                
                // 进度条样式（根据模式切换颜色）
                const progressBarClass = isVehicleMode 
                    ? 'bg-vehicleSecondary' 
                    : 'bg-secondary';
                
                // 状态文本和按钮
                let statusSection = '';
                if (task.status === 'pending') {
                    statusSection = '<span class="text-yellow-400">等待处理</span>';
                } else if (task.status === 'processing') {
                    statusSection = `<span class="text-blue-400">处理中 (${task.progress}%)</span>`;
                } else if (task.status === 'completed') {
                    statusSection = `
                        <div class="flex items-center space-x-2">
                            <span class="text-green-400">处理完成</span>
                            <button class="task-clear-btn px-3 py-1 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded text-sm" 
                                    onclick="downloadTask('${task.id}')">
                                <i class="fa fa-download mr-1"></i> 下载
                            </button>
                        </div>
                    `;
                } else if (task.status === 'failed') {
                    statusSection = `<span class="text-red-400">处理失败: ${task.error || '未知错误'}</span>`;
                }
                
                // 任务HTML结构
                taskEl.innerHTML = `
                    <div class="flex justify-between items-start mb-2">
                        <h4 class="font-medium">${task.name}</h4>
                        <button class="task-clear-btn text-gray-400 hover:text-red-400" 
                                onclick="deleteTask('${task.id}')">
                            <i class="fa fa-times"></i>
                        </button>
                    </div>
                    <div class="w-full bg-gray-700 rounded-full h-2 mb-2">
                        <div class="${progressBarClass} h-2 rounded-full transition-all duration-300" 
                             style="width: ${task.progress}%"></div>
                    </div>
                    <div class="text-sm">${statusSection}</div>
                `;
                
                tasksContainer.appendChild(taskEl);
            });
            
            updateBatchButtonsStatus();
        }
        
        // 下载单个任务
        function downloadTask(taskId) {
            const task = tasks.find(t => t.id === taskId);
            if (!task || task.status !== 'completed' || !task.zipBlob) return;
            
            const url = URL.createObjectURL(task.zipBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = task.zipBlob.name; // 使用之前设置的ZIP文件名
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
        
        // 删除单个任务
        function deleteTask(taskId) {
            tasks = tasks.filter(t => t.id !== taskId);
            updateTasksUI();
        }
        
        // 下载所有已完成任务
        function downloadAllCompletedTasks() {
            const completedTasks = tasks.filter(t => t.status === 'completed' && t.zipBlob);
            if (completedTasks.length === 0) {
                alert('没有已完成的任务可下载');
                return;
            }
            
            // 逐个下载（浏览器限制，无法同时触发多个下载，需延迟）
            completedTasks.forEach((task, index) => {
                setTimeout(() => {
                    downloadTask(task.id);
                }, index * 300); // 每个下载延迟300ms，避免浏览器拦截
            });
        }
        
        // 删除所有任务
        function deleteAllTasks() {
            if (confirm('确定要删除所有任务吗？')) {
                tasks = [];
                updateTasksUI();
            }
        }
        
        // 更新批量按钮（一键下载/删除）状态
        function updateBatchButtonsStatus() {
            const hasCompletedTasks = tasks.some(t => t.status === 'completed');
            const hasTasks = tasks.length > 0;
            
            // 一键下载按钮
            if (hasCompletedTasks) {
                downloadAllBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                downloadAllBtn.disabled = false;
            } else {
                downloadAllBtn.classList.add('opacity-50', 'cursor-not-allowed');
                downloadAllBtn.disabled = true;
            }
            
            // 一键删除按钮
            if (hasTasks) {
                deleteAllBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                deleteAllBtn.disabled = false;
            } else {
                deleteAllBtn.classList.add('opacity-50', 'cursor-not-allowed');
                deleteAllBtn.disabled = true;
            }
            
            // 切换按钮样式（礼物/座驾模式）
            if (isVehicleMode) {
                downloadAllBtn.classList.add('batch-download-btn-vehicle');
                downloadAllBtn.classList.remove('batch-download-btn');
                deleteAllBtn.classList.add('clear-all-all-btn-vehicle');
                deleteAllBtn.classList.remove('clear-all-btn');
            } else {
                downloadAllBtn.classList.add('batch-download-btn');
                downloadAllBtn.classList.remove('batch-download-btn-vehicle');
                deleteAllBtn.classList.add('clear-all-btn');
                deleteAllBtn.classList.remove('clear-all-all-btn-vehicle');
            }
        }
        
        // 切换模式（礼物/座驾）
        function toggleMode(vehicleMode) {
            isVehicleMode = vehicleMode;
            
            // 更新切换按钮样式
            if (vehicleMode) {
                // 座驾模式
                giftToggle.classList.remove('bg-gradient-to-r', 'from-primary', 'to-secondary', 'text-white');
                giftToggle.classList.add('text-gray-300');
                vehicleToggle.classList.add('bg-gradient-to-r', 'from-vehicle', 'to-vehicleSecondary', 'text-white');
                vehicleToggle.classList.remove('text-gray-300');
                
                // 更新装饰条、图标、标题
                document.getElementById('toolDecorBar').classList.remove('from-primary', 'to-secondary');
                document.getElementById('toolDecorBar').classList.add('from-vehicle', 'to-vehicleSecondary');
                document.getElementById('dropIcon').classList.remove('text-primary');
                document.getElementById('dropIcon').classList.add('text-vehicle');
                document.getElementById('toolTitle').textContent = '座驾打包';
                document.getElementById('headerTitle').textContent = '座驾';
                document.getElementById('heroTitle').textContent = '座驾';
                document.getElementById('heroGradient').classList.remove('text-gradient');
                document.getElementById('heroGradient').classList.add('text-gradient-vehicle');
                document.getElementById('heroButton').classList.remove('from-primary', 'to-secondary');
                document.getElementById('heroButton').classList.add('from-vehicle', 'to-vehicleSecondary');
                document.getElementById('headerIcon').classList.remove('text-primary');
                document.getElementById('headerIcon').classList.add('text-vehicle');
                document.getElementById('footerTitle').textContent = '座驾';
                document.getElementById('footerIcon').classList.remove('text-primary');
                document.getElementById('footerIcon').classList.add('text-vehicle');
                
                // 更新功能区和指南区图标颜色
                document.getElementById('feature1').querySelector('div').classList.remove('text-primary');
                document.getElementById('feature1').querySelector('div').classList.add('text-vehicle');
                document.getElementById('feature2').querySelector('div').classList.remove('text-primary');
                document.getElementById('feature2').querySelector('div').classList.add('text-vehicle');
                document.getElementById('feature3').querySelector('div').classList.remove('text-primary');
                document.getElementById('feature3').querySelector('div').classList.add('text-vehicle');
                document.getElementById('guideStep1').querySelector('div').classList.remove('bg-primary/20', 'text-primary');
                document.getElementById('guideStep1').querySelector('div').classList.add('bg-vehicle/20', 'text-vehicle');
                document.getElementById('guideStep2').querySelector('div').classList.remove('bg-primary/20', 'text-primary');
                document.getElementById('guideStep2').querySelector('div').classList.add('bg-vehicle/20', 'text-vehicle');
                document.getElementById('guideStep3').querySelector('div').classList.remove('bg-primary/20', 'text-primary');
                document.getElementById('guideStep3').querySelector('div').classList.add('bg-vehicle/20', 'text-vehicle');
                document.getElementById('guideStep4').querySelector('div').classList.remove('bg-primary/20', 'text-primary');
                document.getElementById('guideStep4').querySelector('div').classList.add('bg-vehicle/20', 'text-vehicle');
                document.getElementById('guideStep5').querySelector('div').classList.remove('bg-primary/20', 'text-primary');
                document.getElementById('guideStep5').querySelector('div').classList.add('bg-vehicle/20', 'text-vehicle');
                document.getElementById('faqIcon1').classList.remove('text-primary');
                document.getElementById('faqIcon1').classList.add('text-vehicle');
                document.getElementById('faqIcon2').classList.remove('text-primary');
                document.getElementById('faqIcon2').classList.add('text-vehicle');
                document.getElementById('faqIcon3').classList.remove('text-primary');
                document.getElementById('faqIcon3').classList.add('text-vehicle');
                document.getElementById('faqIcon4').classList.remove('text-primary');
                document.getElementById('faqIcon4').classList.add('text-vehicle');
                document.getElementById('faqIcon5').classList.remove('text-primary');
                document.getElementById('faqIcon5').classList.add('text-vehicle');
                
                // 更新拖放区域边框
                dropArea.classList.remove('border-gradient');
                dropArea.classList.add('border-gradient-vehicle');
            } else {
                // 礼物模式（恢复默认）
                giftToggle.classList.add('bg-gradient-to-r', 'from-primary', 'to-secondary', 'text-white');
                giftToggle.classList.remove('text-gray-300');
                vehicleToggle.classList.remove('bg-gradient-to-r', 'from-vehicle', 'to-vehicleSecondary', 'text-white');
                vehicleToggle.classList.add('text-gray-300');
                
                // 恢复装饰条、图标、标题
                document.getElementById('toolDecorBar').classList.add('from-primary', 'to-secondary');
                document.getElementById('toolDecorBar').classList.remove('from-vehicle', 'to-vehicleSecondary');
                document.getElementById('dropIcon').classList.add('text-primary');
                document.getElementById('dropIcon').classList.remove('text-vehicle');
                document.getElementById('toolTitle').textContent = '礼物打包';
                document.getElementById('headerTitle').textContent = '礼物';
                document.getElementById('heroTitle').textContent = '礼物';
                document.getElementById('heroGradient').classList.add('text-gradient');
                document.getElementById('heroGradient').classList.remove('text-gradient-vehicle');
                document.getElementById('heroButton').classList.add('from-primary', 'to-secondary');
                document.getElementById('heroButton').classList.remove('from-vehicle', 'to-vehicleSecondary');
                document.getElementById('headerIcon').classList.add('text-primary');
                document.getElementById('headerIcon').classList.remove('text-vehicle');
                document.getElementById('footerTitle').textContent = '礼物';
                document.getElementById('footerIcon').classList.add('text-primary');
                document.getElementById('footerIcon').classList.remove('text-vehicle');
                
                // 恢复功能区和指南区图标颜色
                document.getElementById('feature1').querySelector('div').classList.add('text-primary');
                document.getElementById('feature1').querySelector('div').classList.remove('text-vehicle');
                document.getElementById('feature2').querySelector('div').classList.add('text-primary');
                document.getElementById('feature2').querySelector('div').classList.remove('text-vehicle');
                document.getElementById('feature3').querySelector('div').classList.add('text-primary');
                document.getElementById('feature3').querySelector('div').classList.remove('text-vehicle');
                document.getElementById('guideStep1').querySelector('div').classList.add('bg-primary/20', 'text-primary');
                document.getElementById('guideStep1').querySelector('div').classList.remove('bg-vehicle/20', 'text-vehicle');
                document.getElementById('guideStep2').querySelector('div').classList.add('bg-primary/20', 'text-primary');
                document.getElementById('guideStep2').querySelector('div').classList.remove('bg-vehicle/20', 'text-vehicle');
                document.getElementById('guideStep3').querySelector('div').classList.add('bg-primary/20', 'text-primary');
                document.getElementById('guideStep3').querySelector('div').classList.remove('bg-vehicle/20', 'text-vehicle');
                document.getElementById('guideStep4').querySelector('div').classList.add('bg-primary/20', 'text-primary');
                document.getElementById('guideStep4').querySelector('div').classList.remove('bg-vehicle/20', 'text-vehicle');
                document.getElementById('guideStep5').querySelector('div').classList.add('bg-primary/20', 'text-primary');
                document.getElementById('guideStep5').querySelector('div').classList.remove('bg-vehicle/20', 'text-vehicle');
                document.getElementById('faqIcon1').classList.add('text-primary');
                document.getElementById('faqIcon1').classList.remove('text-vehicle');
                document.getElementById('faqIcon2').classList.add('text-primary');
                document.getElementById('faqIcon2').classList.remove('text-vehicle');
                document.getElementById('faqIcon3').classList.add('text-primary');
                document.getElementById('faqIcon3').classList.remove('text-vehicle');
                document.getElementById('faqIcon4').classList.add('text-primary');
                document.getElementById('faqIcon4').classList.remove('text-vehicle');
                document.getElementById('faqIcon5').classList.add('text-primary');
                document.getElementById('faqIcon5').classList.remove('text-vehicle');
                
                // 恢复拖放区域边框
                dropArea.classList.add('border-gradient');
                dropArea.classList.remove('border-gradient-vehicle');
            }
            
            // 更新任务UI和批量按钮样式
            updateTasksUI();
        }
        
        // 暴露全局函数（供HTML中的onclick调用）
        window.downloadTask = downloadTask;
        window.deleteTask = deleteTask;
    </script>
</body>
</html>