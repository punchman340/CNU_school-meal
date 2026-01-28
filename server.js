const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// 메모리 캐시 (서버 시작 시 로드, 파일 쓰기 후 갱신)
let mealDataCache = null;
let lastCrawlTime = null; // 마지막 크롤링 시간 (쿨다운 체크용)
const REFRESH_COOLDOWN_MS = 5 * 60 * 1000; // 5분 (밀리초)

// 미들웨어
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // public 폴더의 정적 파일 제공

// data.json 초기화 함수
async function initializeDataFile() {
    try {
        await fs.access(DATA_FILE);
    } catch (error) {
        // 파일이 없으면 초기 데이터 생성
        const initialData = {
            lastUpdate: null,
            meals: []
        };
        await fs.writeFile(DATA_FILE, JSON.stringify(initialData, null, 2), 'utf8');
    }
}

// 식단 데이터 읽기 (메모리 캐시에서 반환)
function getMealData() {
    return mealDataCache || { lastUpdate: null, meals: [] };
}

// 식단 데이터를 메모리 캐시에 로드 (서버 시작 시 또는 파일 갱신 후)
async function loadMealDataToCache() {
    try {
        const data = await fs.readFile(DATA_FILE, 'utf8');
        mealDataCache = JSON.parse(data);
        console.log(`📦 메모리 캐시 로드 완료: ${mealDataCache.meals.length}개 식단`);
        return mealDataCache;
    } catch (error) {
        console.error('데이터 파일 읽기 실패:', error);
        mealDataCache = { lastUpdate: null, meals: [] };
        return mealDataCache;
    }
}

// 식단 데이터 저장 (파일 쓰기 + 메모리 캐시 갱신)
async function saveMealData(data) {
    try {
        await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
        mealDataCache = data; // 메모리 캐시 갱신
        console.log(`💾 데이터 저장 및 캐시 갱신 완료: ${data.meals.length}개 식단`);
        return true;
    } catch (error) {
        console.error('데이터 파일 저장 실패:', error);
        return false;
    }
}

// 날짜별 식단 조회 API
app.get('/api/meals', async (req, res) => {
    try {
        const { date, restaurant, refresh } = req.query;
        
        if (!date) {
            return res.status(400).json({ error: '날짜 파라미터가 필요합니다.' });
        }

        const mealData = getMealData();
        
        // 해당 날짜의 식단 필터링
        let dateMeals = mealData.meals.filter(meal => meal.date === date);
        
        // 식당별 필터링
        if (restaurant && restaurant !== 'all') {
            dateMeals = dateMeals.filter(meal => meal.restaurant === restaurant);
        }
        
        // refresh 요청이 있으면 크롤러 실행 (쿨다운 체크)
        if (refresh === 'true') {
            const now = Date.now();
            const timeSinceLastCrawl = lastCrawlTime ? now - lastCrawlTime : Infinity;
            
            if (timeSinceLastCrawl < REFRESH_COOLDOWN_MS) {
                const remainingSeconds = Math.ceil((REFRESH_COOLDOWN_MS - timeSinceLastCrawl) / 1000);
                console.log(`⏳ 크롤링 쿨다운 중... (${remainingSeconds}초 남음)`);
                return res.json({
                    date: date,
                    restaurant: restaurant || 'all',
                    meals: dateMeals,
                    lastUpdate: mealData.lastUpdate,
                    cooldown: true,
                    remainingSeconds: remainingSeconds,
                    message: `최근에 크롤링했습니다. ${remainingSeconds}초 후 다시 시도해주세요.`
                });
            }
            
            console.log('🔄 새로고침 요청:', date);
            lastCrawlTime = now; // 크롤링 시작 시간 기록
            
            try {
                const { crawlMealData } = require('./crawler');
                const crawledMeals = await crawlMealData();
                if (crawledMeals.length > 0) {
                    // 크롤링된 데이터 저장 (메모리 캐시에서 가져와서 병합)
                    const currentData = getMealData();
                    crawledMeals.forEach(meal => {
                        const index = currentData.meals.findIndex(
                            m => m.restaurant === meal.restaurant && 
                                 m.date === meal.date && 
                                 m.type === meal.type
                        );
                        if (index !== -1) {
                            currentData.meals[index] = meal;
                        } else {
                            currentData.meals.push(meal);
                        }
                    });
                    currentData.lastUpdate = new Date().toISOString();
                    await saveMealData(currentData);
                    
                    // 필터링 다시 적용 (갱신된 메모리 캐시에서)
                    dateMeals = currentData.meals.filter(meal => meal.date === date);
                    if (restaurant && restaurant !== 'all') {
                        dateMeals = dateMeals.filter(meal => meal.restaurant === restaurant);
                    }
                }
            } catch (error) {
                console.error('크롤러 실행 오류:', error);
                lastCrawlTime = null; // 에러 시 쿨다운 초기화 (재시도 가능하도록)
            }
        }

        res.json({
            date: date,
            restaurant: restaurant || 'all',
            meals: dateMeals,
            lastUpdate: mealData.lastUpdate
        });
    } catch (error) {
        console.error('식단 조회 오류:', error);
        res.status(500).json({ error: '식단 데이터를 불러오는 중 오류가 발생했습니다.' });
    }
});

// 식당 목록 조회 API
app.get('/api/restaurants', async (req, res) => {
    try {
        const restaurants = [
            '제1학생마루',
            '햇들마루',
            '제2학생마루',
            '명학회관',
            '여수 학생회관',
            '화순 여미샘'
        ];
        res.json({ restaurants });
    } catch (error) {
        console.error('식당 목록 조회 오류:', error);
        res.status(500).json({ error: '식당 목록을 불러오는 중 오류가 발생했습니다.' });
    }
});

// 모든 식단 데이터 조회 API
app.get('/api/meals/all', async (req, res) => {
    try {
        const mealData = getMealData();
        res.json(mealData);
    } catch (error) {
        console.error('전체 식단 조회 오류:', error);
        res.status(500).json({ error: '식단 데이터를 불러오는 중 오류가 발생했습니다.' });
    }
});

// 식단 데이터 업데이트 API (크롤러에서 사용)
app.post('/api/meals', async (req, res) => {
    try {
        const { meals, lastUpdate } = req.body;
        
        if (!meals || !Array.isArray(meals)) {
            return res.status(400).json({ error: '올바른 식단 데이터 형식이 아닙니다.' });
        }

        const currentData = await readMealData();
        
        // 기존 데이터와 병합 (같은 식당, 날짜, 타입은 덮어쓰기)
        meals.forEach(meal => {
            const index = currentData.meals.findIndex(
                m => m.restaurant === meal.restaurant && 
                     m.date === meal.date && 
                     m.type === meal.type
            );
            
            if (index !== -1) {
                currentData.meals[index] = meal;
            } else {
                currentData.meals.push(meal);
            }
        });

        if (lastUpdate) {
            currentData.lastUpdate = lastUpdate;
        }

        const saved = await saveMealData(currentData);
        
        if (saved) {
            res.json({ success: true, message: '식단 데이터가 업데이트되었습니다.' });
        } else {
            res.status(500).json({ error: '데이터 저장에 실패했습니다.' });
        }
    } catch (error) {
        console.error('식단 데이터 업데이트 오류:', error);
        res.status(500).json({ error: '식단 데이터 업데이트 중 오류가 발생했습니다.' });
    }
});

// 서버 시작
async function startServer() {
    await initializeDataFile();
    
    // 서버 시작 시 메모리 캐시 로드
    await loadMealDataToCache();
    
    // 마지막 업데이트 시간을 쿨다운 기준으로 설정
    if (mealDataCache && mealDataCache.lastUpdate) {
        lastCrawlTime = new Date(mealDataCache.lastUpdate).getTime();
        console.log(`⏰ 마지막 크롤링 시간: ${mealDataCache.lastUpdate}`);
    }
    
    app.listen(PORT, () => {
        console.log(`🚀 서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
        console.log(`📁 데이터 파일: ${DATA_FILE}`);
        console.log(`💾 메모리 캐시: ${mealDataCache.meals.length}개 식단 로드됨`);
        console.log(`⏱️  크롤링 쿨다운: ${REFRESH_COOLDOWN_MS / 1000}초`);
    });
}

startServer();
