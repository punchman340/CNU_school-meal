// API 엔드포인트
const API_BASE_URL = window.location.origin;

// DOM 요소
const dateInput = document.getElementById('date-input');
const prevDayBtn = document.getElementById('prev-day');
const nextDayBtn = document.getElementById('next-day');
const refreshBtn = document.getElementById('refresh-btn');
const mealContainer = document.getElementById('meal-container');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('error-message');
const lastUpdate = document.getElementById('last-update');
const restaurantTabs = document.getElementById('restaurant-tabs');

// 현재 선택된 식당
let selectedRestaurant = 'all';

// 오늘 날짜로 초기화
dateInput.valueAsDate = new Date();

// 식당 목록 로드
async function loadRestaurants() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/restaurants`);
        const data = await response.json();
        
        // 식당 탭 생성
        data.restaurants.forEach(restaurant => {
            const tab = document.createElement('button');
            tab.className = 'restaurant-tab';
            tab.textContent = restaurant;
            tab.dataset.restaurant = restaurant;
            tab.addEventListener('click', () => {
                selectRestaurant(restaurant);
            });
            restaurantTabs.appendChild(tab);
        });
    } catch (error) {
        console.error('식당 목록 로드 실패:', error);
    }
}

// 식당 선택
function selectRestaurant(restaurant) {
    selectedRestaurant = restaurant;
    
    // 탭 활성화 상태 업데이트
    document.querySelectorAll('.restaurant-tab').forEach(tab => {
        if (tab.dataset.restaurant === restaurant) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });
    
    // 식단 데이터 다시 로드
    loadMealData();
}

// 이벤트 리스너
prevDayBtn.addEventListener('click', () => {
    const currentDate = new Date(dateInput.value);
    currentDate.setDate(currentDate.getDate() - 1);
    dateInput.valueAsDate = currentDate;
    loadMealData();
});

nextDayBtn.addEventListener('click', () => {
    const currentDate = new Date(dateInput.value);
    currentDate.setDate(currentDate.getDate() + 1);
    dateInput.valueAsDate = currentDate;
    loadMealData();
});

dateInput.addEventListener('change', () => {
    loadMealData();
});

refreshBtn.addEventListener('click', () => {
    // 이미 로딩 중이면 무시
    if (refreshBtn.disabled) {
        return;
    }
    loadMealData(true);
});

// 식단 데이터 로드
async function loadMealData(forceRefresh = false) {
    const selectedDate = dateInput.value;
    
    // 새로고침 버튼 비활성화 및 로딩 표시
    if (forceRefresh) {
        refreshBtn.disabled = true;
        refreshBtn.textContent = '🔄 새로고침 중...';
    }
    
    // 로딩 표시
    showLoading();
    hideError();

    try {
        const url = `${API_BASE_URL}/api/meals?date=${selectedDate}&restaurant=${selectedRestaurant}${forceRefresh ? '&refresh=true' : ''}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        // 쿨다운 메시지 처리
        if (data.cooldown) {
            showError(data.message || `최근에 크롤링했습니다. ${data.remainingSeconds}초 후 다시 시도해주세요.`);
            return;
        }
        
        if (data.error) {
            throw new Error(data.error);
        }

        displayMealData(data);
        updateLastUpdate(data.lastUpdate);
        
    } catch (error) {
        console.error('식단 데이터 로드 실패:', error);
        showError(error.message);
    } finally {
        hideLoading();
        
        // 새로고침 버튼 다시 활성화
        if (forceRefresh) {
            refreshBtn.disabled = false;
            refreshBtn.textContent = '🔄 새로고침';
        }
    }
}

// 식단 데이터 표시
function displayMealData(data) {
    mealContainer.innerHTML = '';

    if (!data.meals || data.meals.length === 0) {
        mealContainer.innerHTML = `
            <div class="meal-day">
                <div class="meal-day-header">${formatDate(data.date)}${data.restaurant !== 'all' ? ` - ${data.restaurant}` : ''}</div>
                <div class="meal-section">
                    <p style="text-align: center; padding: 40px; color: #6c757d;">
                        해당 날짜의 식단 정보가 없습니다.
                    </p>
                </div>
            </div>
        `;
        return;
    }

    // 식당별로 그룹화
    const mealsByRestaurant = {};
    data.meals.forEach(meal => {
        if (!mealsByRestaurant[meal.restaurant]) {
            mealsByRestaurant[meal.restaurant] = [];
        }
        mealsByRestaurant[meal.restaurant].push(meal);
    });

    // 각 식당별로 표시
    Object.keys(mealsByRestaurant).forEach(restaurant => {
        const mealDay = document.createElement('div');
        mealDay.className = 'meal-day';

        const header = document.createElement('div');
        header.className = 'meal-day-header';
        header.textContent = `${formatDate(data.date)} - ${restaurant}`;
        mealDay.appendChild(header);

        const restaurantMeals = mealsByRestaurant[restaurant];

        // 식사 타입 순서 정의
        const mealTypeOrder = [
            { key: 'breakfast', label: '🌅 조식' },
            { key: 'lunch_korean', label: '☀️ 중식-한식' },
            { key: 'lunch_simple', label: '☀️ 중식-간편식' },
            { key: 'lunch_special', label: '☀️ 중식-일품' },
            { key: 'dinner', label: '🌙 석식' }
        ];

        mealTypeOrder.forEach(mealType => {
            const meals = restaurantMeals.filter(m => m.type === mealType.key);
            
            if (meals.length > 0) {
                meals.forEach(meal => {
                    const section = document.createElement('div');
                    section.className = 'meal-section';

                    const typeLabel = document.createElement('div');
                    typeLabel.className = 'meal-type';
                    typeLabel.textContent = mealType.label;
                    section.appendChild(typeLabel);

                    const itemsList = document.createElement('ul');
                    itemsList.className = 'meal-items';

                    if (meal.items && meal.items.length > 0) {
                        meal.items.forEach(item => {
                            const listItem = document.createElement('li');
                            listItem.className = 'meal-item';
                            listItem.textContent = item;
                            itemsList.appendChild(listItem);
                        });
                    } else {
                        const listItem = document.createElement('li');
                        listItem.className = 'meal-item empty';
                        listItem.textContent = '메뉴 정보가 없습니다.';
                        itemsList.appendChild(listItem);
                    }

                    section.appendChild(itemsList);
                    mealDay.appendChild(section);
                });
            }
        });

        mealContainer.appendChild(mealDay);
    });
}

// 날짜 포맷팅
function formatDate(dateString) {
    const date = new Date(dateString);
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dayName = days[date.getDay()];
    
    return `${year}년 ${month}월 ${day}일 (${dayName})`;
}

// 로딩 표시
function showLoading() {
    loading.classList.add('active');
    mealContainer.style.display = 'none';
}

function hideLoading() {
    loading.classList.remove('active');
    mealContainer.style.display = 'block';
}

// 에러 표시
function showError(message) {
    errorMessage.style.display = 'block';
    errorMessage.querySelector('.error-detail').textContent = message;
    mealContainer.innerHTML = '';
}

function hideError() {
    errorMessage.style.display = 'none';
}

// 마지막 업데이트 시간 표시
function updateLastUpdate(timestamp) {
    if (timestamp) {
        const date = new Date(timestamp);
        lastUpdate.textContent = date.toLocaleString('ko-KR');
    } else {
        lastUpdate.textContent = '-';
    }
}

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    // HTML에 미리 존재하는 "전체" 탭에도 클릭 이벤트를 연결
    const allTab = document.querySelector('.restaurant-tab[data-restaurant="all"]');
    if (allTab) {
        allTab.addEventListener('click', () => {
            selectRestaurant('all');
        });
    }

    loadRestaurants().then(() => {
        loadMealData();
    });
});
