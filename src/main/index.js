import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import fs from 'fs'
import path from 'path'
import https from 'https'

function createWindow() {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 870,
    minWidth: 1200,
    minHeight: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : { icon }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      webSecurity: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  //

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  // Save image from URL or Base64 to local disk
  ipcMain.handle('save-image', async (event, urlOrBase64, id) => {
    try {
      const userDataPath = app.getPath('userData')
      const imagesDir = path.join(userDataPath, 'images')

      if (!fs.existsSync(imagesDir)) {
        fs.mkdirSync(imagesDir, { recursive: true })
      }

      const fileName = `${id}.png`
      const filePath = path.join(imagesDir, fileName)

      if (urlOrBase64.startsWith('data:')) {
        // Handle Base64
        const base64Data = urlOrBase64.replace(/^data:image\/\w+;base64,/, '')
        fs.writeFileSync(filePath, base64Data, 'base64')
      } else {
        // Handle URL
        await new Promise((resolve, reject) => {
          const request = https.get(urlOrBase64, (response) => {
            if (response.statusCode !== 200) {
              reject(new Error(`Failed to download image: ${response.statusCode}`))
              return
            }
            const fileStream = fs.createWriteStream(filePath)
            response.pipe(fileStream)
            fileStream.on('finish', () => {
              fileStream.close()
              resolve()
            })
            fileStream.on('error', (err) => {
              fs.unlink(filePath, () => {}) // Delete partial file
              reject(err)
            })
          })
          request.on('error', (err) => {
            fs.unlink(filePath, () => {})
            reject(err)
          })
        })
      }

      return filePath // Return absolute path, let renderer handle file:// protocol if needed
    } catch (error) {
      console.error('Failed to save image:', error)
      throw error
    }
  })

  // Delete local image file
  ipcMain.handle('delete-image', async (event, filePath) => {
    try {
      if (!filePath) return false

      // Remove protocol if present
      let finalPath = filePath
      if (filePath.startsWith('file://')) {
        finalPath = filePath.replace('file://', '')
      }

      // Decode URL if needed
      finalPath = decodeURIComponent(finalPath)

      // Check if file exists
      if (fs.existsSync(finalPath)) {
        fs.unlinkSync(finalPath)
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to delete image:', error)
      return false
    }
  })

  // Import local file to asset library
  ipcMain.handle('import-file', async (event, sourcePath) => {
    try {
      const userDataPath = app.getPath('userData')
      const imagesDir = path.join(userDataPath, 'images')

      if (!fs.existsSync(imagesDir)) {
        fs.mkdirSync(imagesDir, { recursive: true })
      }

      // Get extension from source file
      const ext = path.extname(sourcePath)
      const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2)
      const fileName = `${id}${ext}`
      const destPath = path.join(imagesDir, fileName)

      // Copy file
      fs.copyFileSync(sourcePath, destPath)

      return {
        path: `file://${destPath}`,
        id: id
      }
    } catch (error) {
      console.error('Failed to import file:', error)
      throw error
    }
  })

  // Import local file buffer to asset library
  ipcMain.handle('import-file-buffer', async (event, arrayBuffer, fileName) => {
    try {
      const userDataPath = app.getPath('userData')
      const imagesDir = path.join(userDataPath, 'images')

      if (!fs.existsSync(imagesDir)) {
        fs.mkdirSync(imagesDir, { recursive: true })
      }

      // Generate unique filename
      const ext = path.extname(fileName)
      const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2)
      const newFileName = `${id}${ext}`
      const destPath = path.join(imagesDir, newFileName)

      // Convert ArrayBuffer to Buffer
      const buffer = Buffer.from(arrayBuffer)

      // Write file
      fs.writeFileSync(destPath, buffer)

      return {
        path: `file://${destPath}`,
        id: id
      }
    } catch (error) {
      console.error('Failed to import file buffer:', error)
      throw error
    }
  })

  // Export local file (Save As)
  ipcMain.handle('export-file', async (event, sourcePath) => {
    try {
      if (!sourcePath) return false

      // Clean path
      let finalSourcePath = sourcePath
      if (sourcePath.startsWith('file://')) {
        finalSourcePath = sourcePath.replace('file://', '')
      }

      // Decode URL if needed
      finalSourcePath = decodeURIComponent(finalSourcePath)

      if (!fs.existsSync(finalSourcePath)) {
        throw new Error(`File not found: ${finalSourcePath}`)
      }

      const win = BrowserWindow.getFocusedWindow()
      const { filePath, canceled } = await dialog.showSaveDialog(win, {
        defaultPath: path.basename(finalSourcePath),
        filters: [
          { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] },
          { name: 'Videos', extensions: ['mp4', 'webm'] },
          { name: 'All Files', extensions: ['*'] }
        ]
      })

      if (canceled || !filePath) {
        return false
      }

      fs.copyFileSync(finalSourcePath, filePath)
      return true
    } catch (error) {
      console.error('Failed to export file:', error)
      return false
    }
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
